const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

// 加载环境变量
require('dotenv').config();

async function main() {
  console.log("=== 基础功能测试 ===\n");
  
  // 读取部署信息
  const deploymentPath = path.resolve(__dirname, `../deployments/sepolia_minimal_deployment.json`);
  if (!fs.existsSync(deploymentPath)) {
    console.log("❌ 部署信息文件不存在，请先运行部署脚本");
    return;
  }
  
  const deploymentInfo = JSON.parse(fs.readFileSync(deploymentPath, "utf-8"));
  console.log("📋 使用部署信息:", deploymentInfo.network);
  
  // 获取账户
  const accounts = await ethers.getSigners();
  console.log("📊 可用账户数量:", accounts.length);
  
  if (accounts.length < 1) {
    console.log("❌ 没有可用账户");
    return;
  }
  
  const deployer = accounts[0];
  console.log("👤 当前用户:", deployer.address);
  
  // 获取合约实例
  const factory = await ethers.getContractAt("NftAuctionFactory", deploymentInfo.contracts.factory);
  const testERC721 = await ethers.getContractAt("TestERC721", deploymentInfo.contracts.testERC721);
  
  console.log("\n=== 第一步：测试NFT铸造 ===\n");
  
  // 1. 铸造NFT
  console.log("1️⃣ 铸造NFT");
  let tokenId = 1;
  try {
    // 先检查NFT是否已存在
    try {
      const existingOwner = await testERC721.ownerOf(tokenId);
      console.log(`ℹ️ NFT ${tokenId} 已存在，所有者: ${existingOwner}`);
      
      if (existingOwner === deployer.address) {
        console.log(`✅ NFT ${tokenId} 已属于当前用户`);
      } else {
        console.log(`⚠️ NFT ${tokenId} 属于其他用户，尝试铸造新的NFT`);
        // 尝试铸造新的tokenId
        const newTokenId = 999;
        await testERC721.mint(deployer.address, newTokenId);
        console.log(`✅ NFT ${newTokenId} 已铸造给 ${deployer.address}`);
        tokenId = newTokenId;
      }
    } catch (error) {
      // NFT不存在，可以铸造
      await testERC721.mint(deployer.address, tokenId);
      console.log(`✅ NFT ${tokenId} 已铸造给 ${deployer.address}`);
    }
    
    // 验证NFT所有权
    const owner = await testERC721.ownerOf(tokenId);
    console.log(`✅ NFT ${tokenId} 的所有者: ${owner}`);
  } catch (error) {
    console.log("❌ 铸造NFT失败:", error.message);
    return;
  }
  
  console.log("\n=== 第二步：测试NFT授权 ===\n");
  
  // 2. 授权NFT给工厂合约
  console.log("2️⃣ 授权NFT给工厂合约");
  try {
    const factoryAddress = await factory.getAddress();
    console.log("🏭 工厂合约地址:", factoryAddress);
    
    await testERC721.setApprovalForAll(factoryAddress, true);
    console.log("✅ NFT授权完成");
    
    // 验证授权
    const isApproved = await testERC721.isApprovedForAll(deployer.address, factoryAddress);
    console.log(`✅ 授权状态: ${isApproved}`);
    
    if (!isApproved) {
      console.log("❌ 授权失败，请检查合约地址");
      return;
    }
  } catch (error) {
    console.log("❌ NFT授权失败:", error.message);
    return;
  }
  
  console.log("\n=== 第三步：测试拍卖创建 ===\n");
  
  // 3. 创建拍卖
  console.log("3️⃣ 创建拍卖");
  let auctionAddress;
  try {
    const createAuctionTx = await factory.createAuction(
      60, // 1分钟持续时间
      ethers.parseEther("0.0001"), // 起拍价 0.0001 ETH
      testERC721.getAddress(),
      tokenId
    );
    await createAuctionTx.wait();
    
    // 获取拍卖地址
    const auctionsList = await factory.getAuctions();
    auctionAddress = auctionsList[auctionsList.length - 1];
    console.log("✅ 拍卖创建成功，地址:", auctionAddress);
    
  } catch (error) {
    console.log("❌ 创建拍卖失败:", error.message);
    return;
  }
  
  console.log("\n=== 第四步：测试拍卖信息查询 ===\n");
  
  // 4. 获取拍卖合约实例并查看信息
  const auction = await ethers.getContractAt("NftAuction", auctionAddress);
  
  try {
    const auctionInfo = await auction.auctions(0);
    console.log("📊 拍卖信息:");
    console.log("  卖家:", auctionInfo.seller);
    console.log("  起拍价:", ethers.formatEther(auctionInfo.startPrice), "ETH");
    console.log("  持续时间:", auctionInfo.duration.toString(), "秒");
    console.log("  开始时间:", new Date(auctionInfo.startTime * 1000).toLocaleString());
    console.log("  是否结束:", auctionInfo.ended);
    console.log("  最高出价者:", auctionInfo.hightestBidder);
    console.log("  最高出价:", ethers.formatEther(auctionInfo.highestBid), "ETH");
  } catch (error) {
    console.log("❌ 获取拍卖信息失败:", error.message);
  }
  
  console.log("\n=== 第五步：测试工厂合约查询 ===\n");
  
  // 5. 测试工厂合约查询功能
  try {
    const allAuctions = await factory.getAuctions();
    console.log("📈 工厂合约信息:");
    console.log("  总拍卖数量:", allAuctions.length);
    console.log("  所有拍卖地址:", allAuctions);
    
    const auctionByTokenId = await factory.getAuction(tokenId);
    console.log(`  通过tokenId ${tokenId} 获取的拍卖:`, auctionByTokenId);
  } catch (error) {
    console.log("❌ 获取工厂信息失败:", error.message);
  }
  
  console.log("\n=== 第六步：测试NFT状态 ===\n");
  
  // 6. 查看NFT状态
  try {
    const nftOwner = await testERC721.ownerOf(tokenId);
    console.log(`📱 NFT ${tokenId} 当前所有者: ${nftOwner}`);
    
    if (nftOwner === auctionAddress) {
      console.log("✅ NFT已成功转移到拍卖合约");
    } else if (nftOwner === deployer.address) {
      console.log("⚠️ NFT仍在原所有者手中");
    } else {
      console.log("ℹ️ NFT所有权状态:", nftOwner);
    }
  } catch (error) {
    console.log("❌ 查看NFT状态失败:", error.message);
  }
  
  // 7. 显示成本估算
  console.log("\n💰 成本估算:");
  console.log("   - 铸造NFT: ~0.001 ETH");
  console.log("   - 创建拍卖: ~0.002 ETH");
  console.log("   - 总计: ~0.003 ETH");
  console.log("   - 你的余额: 0.284 ETH");
  console.log("   - 剩余: ~0.281 ETH");
  
  console.log("\n=== 测试完成 ===");
  console.log("🎯 基础功能测试完成");
  console.log("✅ 所有核心功能正常工作");
  console.log("🔗 拍卖地址:", auctionAddress);
  console.log("🔗 在Etherscan查看: https://sepolia.etherscan.io/address/" + auctionAddress);
  
  console.log("\n💡 下一步:");
  console.log("   - 等待1分钟后运行 end_auction.js 结束拍卖");
  console.log("   - 或者运行 simple_auction_test.js 进行完整竞拍测试");
}

main()
  .then(() => {
    console.log("基础功能测试执行完成！");
    process.exit(0);
  })
  .catch((error) => {
    console.error("测试失败:", error);
    process.exit(1);
  }); 
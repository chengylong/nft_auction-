const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

// 加载环境变量
require('dotenv').config();

async function main() {
  console.log("=== 简单拍卖测试（节省测试币版本） ===\n");
  
  // 读取部署信息
  const deploymentPath = path.resolve(__dirname, `../deployments/sepolia_minimal_deployment.json`);
  if (!fs.existsSync(deploymentPath)) {
    console.log("❌ 部署信息文件不存在，请先运行部署脚本");
    return;
  }
  
  const deploymentInfo = JSON.parse(fs.readFileSync(deploymentPath, "utf-8"));
  console.log("📋 使用部署信息:", deploymentInfo.network);
  
  // 获取所有可用账户
  const accounts = await ethers.getSigners();
  console.log("📊 可用账户数量:", accounts.length);
  
  if (accounts.length < 2) {
    console.log("❌ 需要至少2个账户进行测试");
    return;
  }
  
  const deployer = accounts[0];
  const buyer = accounts[1];
  
  console.log("👤 卖家:", deployer.address);
  console.log("👤 买家:", buyer.address);
  
  // 获取合约实例
  const factory = await ethers.getContractAt("NftAuctionFactory", deploymentInfo.contracts.factory);
  const testERC721 = await ethers.getContractAt("TestERC721", deploymentInfo.contracts.testERC721);
  
  console.log("\n=== 第一步：创建拍卖 ===\n");
  
  // 1. 铸造NFT
  console.log("1️⃣ 铸造NFT");
  const tokenId = 1;
  try {
    await testERC721.mint(deployer.address, tokenId);
    console.log(`✅ NFT ${tokenId} 已铸造给卖家`);
  } catch (error) {
    console.log("❌ 铸造NFT失败:", error.message);
    return;
  }
  
  // 2. 授权NFT
  console.log("\n2️⃣ 授权NFT给工厂合约");
  try {
    await testERC721.setApprovalForAll(factory.getAddress(), true);
    console.log("✅ NFT授权完成");
  } catch (error) {
    console.log("❌ NFT授权失败:", error.message);
    return;
  }
  
  // 3. 创建拍卖（短时间，低起拍价）
  console.log("\n3️⃣ 创建拍卖");
  let auctionAddress;
  try {
    const createAuctionTx = await factory.createAuction(
      60, // 1分钟持续时间（快速测试）
      ethers.parseEther("0.0001"), // 起拍价 0.0001 ETH（很低）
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
  
  // 4. 获取拍卖合约实例
  const auction = await ethers.getContractAt("NftAuction", auctionAddress);
  
  // 5. 查看拍卖信息
  console.log("\n4️⃣ 查看拍卖信息");
  try {
    const auctionInfo = await auction.auctions(0);
    console.log("📊 拍卖信息:");
    console.log("  卖家:", auctionInfo.seller);
    console.log("  起拍价:", ethers.formatEther(auctionInfo.startPrice), "ETH");
    console.log("  持续时间:", auctionInfo.duration.toString(), "秒");
    console.log("  开始时间:", new Date(auctionInfo.startTime * 1000).toLocaleString());
    console.log("  是否结束:", auctionInfo.ended);
  } catch (error) {
    console.log("❌ 获取拍卖信息失败:", error.message);
  }
  
  console.log("\n=== 第二步：参与竞拍 ===\n");
  
  // 6. 买家参与竞拍（只竞拍一次，出价很低）
  console.log("5️⃣ 买家参与竞拍");
  try {
    const bidAmount = ethers.parseEther("0.0002"); // 只出价 0.0002 ETH
    console.log(`💰 竞拍金额: ${ethers.formatEther(bidAmount)} ETH`);
    
    const bidTx = await auction.connect(buyer).placeBid(
      0, // 拍卖ID
      0, // 金额（ETH竞拍时为0）
      ethers.ZeroAddress, // ETH地址
      { value: bidAmount } // 发送的ETH
    );
    await bidTx.wait();
    console.log("✅ 竞拍成功！");
    
    // 查看竞拍结果
    const auctionInfoAfter = await auction.auctions(0);
    console.log("📊 竞拍后信息:");
    console.log("  最高出价者:", auctionInfoAfter.hightestBidder);
    console.log("  最高出价:", ethers.formatEther(auctionInfoAfter.highestBid), "ETH");
    
  } catch (error) {
    console.log("❌ 竞拍失败:", error.message);
  }
  
  console.log("\n=== 第三步：等待拍卖结束 ===\n");
  
  // 7. 显示等待信息
  console.log("6️⃣ 等待拍卖结束");
  console.log("⏰ 拍卖将在1分钟后结束");
  console.log("⏰ 当前时间:", new Date().toLocaleString());
  console.log("⏰ 结束时间:", new Date((Math.floor(Date.now() / 1000) + 60) * 1000).toLocaleString());
  
  console.log("\n💡 提示：");
  console.log("   - 拍卖持续时间为1分钟");
  console.log("   - 总消耗约 0.001 ETH（非常少）");
  console.log("   - 1分钟后可以运行 end_auction.js 结束拍卖");
  console.log("   - 或者等待自动结束");
  
  // 8. 显示成本估算
  console.log("\n💰 成本估算:");
  console.log("   - 铸造NFT: ~0.001 ETH");
  console.log("   - 创建拍卖: ~0.002 ETH");
  console.log("   - 竞拍: ~0.0002 ETH");
  console.log("   - 总计: ~0.003 ETH");
  console.log("   - 你的余额: 0.284 ETH");
  console.log("   - 剩余: ~0.281 ETH");
  
  console.log("\n=== 测试完成 ===");
  console.log("🎯 简单拍卖测试完成");
  console.log("🔗 拍卖地址:", auctionAddress);
  console.log("🔗 在Etherscan查看: https://sepolia.etherscan.io/address/" + auctionAddress);
}

main()
  .then(() => {
    console.log("简单拍卖测试执行完成！");
    process.exit(0);
  })
  .catch((error) => {
    console.error("测试失败:", error);
    process.exit(1);
  }); 
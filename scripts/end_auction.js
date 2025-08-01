const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

// 加载环境变量
require('dotenv').config();

async function main() {
  console.log("=== 结束拍卖脚本 ===\n");
  
  // 读取部署信息
  const deploymentPath = path.resolve(__dirname, `../deployments/sepolia_minimal_deployment.json`);
  if (!fs.existsSync(deploymentPath)) {
    console.log("❌ 部署信息文件不存在，请先运行部署脚本");
    return;
  }
  
  const deploymentInfo = JSON.parse(fs.readFileSync(deploymentPath, "utf-8"));
  console.log("📋 使用部署信息:", deploymentInfo.network);
  
  const [deployer] = await ethers.getSigners();
  console.log("👤 当前用户:", deployer.address);
  
  // 获取工厂合约实例
  const factory = await ethers.getContractAt("NftAuctionFactory", deploymentInfo.contracts.factory);
  const testERC721 = await ethers.getContractAt("TestERC721", deploymentInfo.contracts.testERC721);
  
  // 获取所有拍卖
  console.log("\n1️⃣ 获取所有拍卖");
  try {
    const auctions = await factory.getAuctions();
    console.log("📊 总拍卖数量:", auctions.length);
    
    if (auctions.length === 0) {
      console.log("❌ 没有找到任何拍卖");
      return;
    }
    
    // 遍历所有拍卖
    for (let i = 0; i < auctions.length; i++) {
      const auctionAddress = auctions[i];
      console.log(`\n🔍 检查拍卖 ${i + 1}: ${auctionAddress}`);
      
      const auction = await ethers.getContractAt("NftAuction", auctionAddress);
      
      try {
        const auctionInfo = await auction.auctions(0);
        console.log("📊 拍卖信息:");
        console.log("  卖家:", auctionInfo.seller);
        console.log("  最高出价者:", auctionInfo.hightestBidder);
        console.log("  最高出价:", ethers.formatEther(auctionInfo.highestBid), "ETH");
        console.log("  是否结束:", auctionInfo.ended);
        console.log("  开始时间:", new Date(auctionInfo.startTime * 1000).toLocaleString());
        console.log("  持续时间:", auctionInfo.duration.toString(), "秒");
        
        const currentTime = Math.floor(Date.now() / 1000);
        const endTime = auctionInfo.startTime + auctionInfo.duration;
        const timeRemaining = endTime - currentTime;
        
        console.log("  当前时间:", new Date(currentTime * 1000).toLocaleString());
        console.log("  结束时间:", new Date(endTime * 1000).toLocaleString());
        console.log("  剩余时间:", timeRemaining > 0 ? `${timeRemaining}秒` : "已结束");
        
        // 检查是否可以结束拍卖
        if (currentTime >= endTime && !auctionInfo.ended) {
          console.log("✅ 拍卖时间已到，可以结束拍卖");
          
          // 结束拍卖
          console.log("🔄 正在结束拍卖...");
          const endTx = await auction.endAuction(0);
          await endTx.wait();
          console.log("✅ 拍卖结束成功！");
          
          // 查看结束后的状态
          const finalInfo = await auction.auctions(0);
          console.log("📊 结束后的拍卖信息:");
          console.log("  是否结束:", finalInfo.ended);
          console.log("  最高出价者:", finalInfo.hightestBidder);
          console.log("  最高出价:", ethers.formatEther(finalInfo.highestBid), "ETH");
          
          // 查看NFT所有权
          try {
            const nftOwner = await testERC721.ownerOf(auctionInfo.tokenId);
            console.log(`📱 NFT ${auctionInfo.tokenId} 当前所有者: ${nftOwner}`);
            
            if (nftOwner === finalInfo.hightestBidder) {
              console.log("✅ NFT已成功转移给获胜者");
            } else if (nftOwner === auctionAddress) {
              console.log("⚠️ NFT仍在拍卖合约中");
            } else {
              console.log("ℹ️ NFT所有权状态:", nftOwner);
            }
          } catch (error) {
            console.log("❌ 查看NFT所有权失败:", error.message);
          }
          
        } else if (auctionInfo.ended) {
          console.log("✅ 拍卖已经结束");
        } else {
          console.log("⏳ 拍卖仍在进行中，剩余时间:", timeRemaining, "秒");
          
          // 询问是否要强制结束（仅用于测试）
          console.log("💡 提示：如果这是测试，你可以修改合约或等待时间结束");
        }
        
      } catch (error) {
        console.log("❌ 获取拍卖信息失败:", error.message);
      }
    }
    
  } catch (error) {
    console.log("❌ 获取拍卖列表失败:", error.message);
  }
  
  console.log("\n=== 脚本执行完成 ===");
}

main()
  .then(() => {
    console.log("结束拍卖脚本执行完成！");
    process.exit(0);
  })
  .catch((error) => {
    console.error("脚本执行失败:", error);
    process.exit(1);
  }); 
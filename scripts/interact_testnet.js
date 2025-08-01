const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  // 读取部署信息
  const network = await ethers.provider.getNetwork();
  const deploymentPath = path.resolve(__dirname, `../deployments/${network.name}_deployment.json`);
  
  if (!fs.existsSync(deploymentPath)) {
    console.error("部署信息文件不存在:", deploymentPath);
    console.log("请先运行部署脚本: npx hardhat run deploy/deploy_testnet.js --network <network>");
    return;
  }

  const deploymentInfo = JSON.parse(fs.readFileSync(deploymentPath, "utf-8"));
  console.log("使用部署信息:", deploymentInfo.network);

  const [deployer, user1, user2] = await ethers.getSigners();
  console.log("当前账户:", deployer.address);

  // 获取合约实例
  const factory = await ethers.getContractAt("NftAuctionFactory", deploymentInfo.contracts.factory);
  const testERC20 = await ethers.getContractAt("TestERC20", deploymentInfo.contracts.testERC20);
  const testERC721 = await ethers.getContractAt("TestERC721", deploymentInfo.contracts.testERC721);

  console.log("\n=== 开始交互测试 ===");

  // 1. 铸造NFT
  console.log("\n1. 铸造NFT...");
  const tokenId = 1;
  await testERC721.mint(deployer.address, tokenId);
  console.log(`NFT ${tokenId} 已铸造给 ${deployer.address}`);

  // 2. 授权NFT给工厂合约
  console.log("\n2. 授权NFT给工厂合约...");
  await testERC721.setApprovalForAll(factory.getAddress(), true);
  console.log("NFT授权完成");

  // 3. 创建拍卖
  console.log("\n3. 创建拍卖...");
  const createAuctionTx = await factory.createAuction(
    300, // 5分钟持续时间
    ethers.parseEther("0.01"), // 起拍价 0.01 ETH
    testERC721.getAddress(),
    tokenId
  );
  const createAuctionReceipt = await createAuctionTx.wait();
  
  // 获取拍卖地址
  const auctionsList = await factory.getAuctions();
  const auctionAddress = auctionsList[auctionsList.length - 1];
  console.log("拍卖合约地址:", auctionAddress);

  // 4. 获取拍卖合约实例
  const auction = await ethers.getContractAt("NftAuction", auctionAddress);

  // 5. 设置价格预言机
  console.log("\n4. 设置价格预言机...");
  await auction.setPriceFeed(ethers.ZeroAddress, deploymentInfo.contracts.priceFeedEth);
  await auction.setPriceFeed(testERC20.getAddress(), deploymentInfo.contracts.priceFeedUSDC);
  console.log("价格预言机设置完成");

  // 6. 给用户转账USDC
  console.log("\n5. 给用户转账USDC...");
  await testERC20.transfer(user1.address, ethers.parseEther("1000"));
  await testERC20.transfer(user2.address, ethers.parseEther("1000"));
  console.log("USDC转账完成");

  // 7. 参与竞价
  console.log("\n6. 参与竞价...");
  
  // 用户1用ETH竞价
  await auction.connect(user1).placeBid(0, 0, ethers.ZeroAddress, { 
    value: ethers.parseEther("0.02") 
  });
  console.log("用户1 ETH竞价: 0.02 ETH");

  // 用户2用USDC竞价
  await testERC20.connect(user2).approve(auctionAddress, ethers.MaxUint256);
  await auction.connect(user2).placeBid(0, ethers.parseEther("50"), testERC20.getAddress());
  console.log("用户2 USDC竞价: 50 USDC");

  // 用户1再次用ETH竞价
  await auction.connect(user1).placeBid(0, 0, ethers.ZeroAddress, { 
    value: ethers.parseEther("0.03") 
  });
  console.log("用户1 ETH竞价: 0.03 ETH");

  // 8. 等待拍卖结束
  console.log("\n7. 等待拍卖结束...");
  console.log("等待5分钟...");
  await new Promise((resolve) => setTimeout(resolve, 5 * 60 * 1000));

  // 9. 结束拍卖
  console.log("\n8. 结束拍卖...");
  await auction.endAuction(0);
  console.log("拍卖已结束");

  // 10. 查看结果
  console.log("\n9. 查看拍卖结果...");
  const auctionResult = await auction.auctions(0);
  console.log("拍卖结果:", {
    seller: auctionResult.seller,
    highestBidder: auctionResult.hightestBidder,
    highestBid: ethers.formatEther(auctionResult.highestBid),
    ended: auctionResult.ended
  });

  // 11. 查看NFT所有权
  const owner = await testERC721.ownerOf(tokenId);
  console.log("NFT新所有者:", owner);

  // 12. 查看工厂合约信息
  console.log("\n10. 查看工厂合约信息...");
  const allAuctions = await factory.getAuctions();
  const auctionByTokenId = await factory.getAuction(tokenId);
  console.log("所有拍卖数量:", allAuctions.length);
  console.log("通过tokenId获取的拍卖:", auctionByTokenId);

  console.log("\n=== 交互测试完成 ===");
}

main()
  .then(() => {
    console.log("交互脚本执行完成！");
    process.exit(0);
  })
  .catch((error) => {
    console.error("交互失败:", error);
    process.exit(1);
  }); 
const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  // 读取部署信息
  const network = await ethers.provider.getNetwork();
  const deploymentPath = path.resolve(__dirname, `../deployments/${network.name}_minimal_deployment.json`);
  
  if (!fs.existsSync(deploymentPath)) {
    console.error("部署信息文件不存在:", deploymentPath);
    console.log("请先运行最小化部署脚本: npx hardhat run deploy/deploy_minimal.js --network <network>");
    return;
  }

  const deploymentInfo = JSON.parse(fs.readFileSync(deploymentPath, "utf-8"));
  console.log("使用部署信息:", deploymentInfo.network);

  const [deployer] = await ethers.getSigners();
  console.log("当前账户:", deployer.address);

  // 获取合约实例
  const factory = await ethers.getContractAt("NftAuctionFactory", deploymentInfo.contracts.factory);
  const testERC721 = await ethers.getContractAt("TestERC721", deploymentInfo.contracts.testERC721);

  console.log("\n=== 开始最小化交互测试 ===");

  // 1. 铸造NFT
  console.log("\n1. 铸造NFT...");
  const tokenId = 1;
  await testERC721.mint(deployer.address, tokenId);
  console.log(`✅ NFT ${tokenId} 已铸造给 ${deployer.address}`);

  // 2. 授权NFT给工厂合约
  console.log("\n2. 授权NFT给工厂合约...");
  await testERC721.setApprovalForAll(factory.getAddress(), true);
  console.log("✅ NFT授权完成");

  // 3. 创建拍卖（只使用ETH，不需要其他代币）
  console.log("\n3. 创建拍卖...");
  const createAuctionTx = await factory.createAuction(
    60, // 1分钟持续时间（快速测试）
    ethers.parseEther("0.001"), // 起拍价 0.001 ETH（很低）
    testERC721.getAddress(),
    tokenId
  );
  const createAuctionReceipt = await createAuctionTx.wait();
  
  // 获取拍卖地址
  const auctionsList = await factory.getAuctions();
  const auctionAddress = auctionsList[auctionsList.length - 1];
  console.log("✅ 拍卖合约地址:", auctionAddress);

  // 4. 获取拍卖合约实例
  const auction = await ethers.getContractAt("NftAuction", auctionAddress);

  // 5. 查看拍卖信息
  console.log("\n4. 查看拍卖信息...");
  const auctionInfo = await auction.auctions(0);
  console.log("拍卖信息:", {
    seller: auctionInfo.seller,
    duration: auctionInfo.duration.toString(),
    startPrice: ethers.formatEther(auctionInfo.startPrice),
    startTime: new Date(auctionInfo.startTime * 1000).toLocaleString(),
    ended: auctionInfo.ended
  });

  // 6. 查看工厂合约信息
  console.log("\n5. 查看工厂合约信息...");
  const allAuctions = await factory.getAuctions();
  const auctionByTokenId = await factory.getAuction(tokenId);
  console.log("✅ 所有拍卖数量:", allAuctions.length);
  console.log("✅ 通过tokenId获取的拍卖:", auctionByTokenId);

  console.log("\n=== 最小化交互测试完成 ===");
  console.log("💡 提示: 由于没有部署价格预言机，无法进行竞价测试");
  console.log("💡 提示: 如果需要完整测试，可以稍后部署其他合约");
}

main()
  .then(() => {
    console.log("最小化交互脚本执行完成！");
    process.exit(0);
  })
  .catch((error) => {
    console.error("交互失败:", error);
    process.exit(1);
  }); 
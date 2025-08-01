const { deployments, ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

module.exports = async ({ getNamedAccounts, deployments }) => {
  const { save } = deployments;
  const { deployer } = await getNamedAccounts();
  console.log("部署用户地址:", deployer);

  // 首先部署NftAuction实现合约
  const NftAuction = await ethers.getContractFactory("NftAuction");
  const nftAuctionImplementation = await NftAuction.deploy();
  await nftAuctionImplementation.waitForDeployment();
  const implementationAddress = await nftAuctionImplementation.getAddress();
  console.log("NftAuction实现合约地址:", implementationAddress);

  // 然后部署工厂合约
  const NftAuctionFactory = await ethers.getContractFactory("NftAuctionFactory");
  const factory = await NftAuctionFactory.deploy(implementationAddress);
  await factory.waitForDeployment();
  const factoryAddress = await factory.getAddress();
  console.log("NftAuctionFactory地址:", factoryAddress);

  // 保存部署信息
  const storagePath = path.resolve(__dirname, "./.cache/factoryDeployment.json");
  fs.writeFileSync(
    storagePath,
    JSON.stringify({
      factoryAddress,
      implementationAddress,
      factoryAbi: NftAuctionFactory.interface.format("json"),
      implementationAbi: NftAuction.interface.format("json"),
    })
  );

  // 保存到hardhat部署记录
  await save("NftAuctionFactory", {
    abi: NftAuctionFactory.interface.format("json"),
    address: factoryAddress,
    args: [implementationAddress],
    log: true,
  });

  await save("NftAuctionImplementation", {
    abi: NftAuction.interface.format("json"),
    address: implementationAddress,
    args: [],
    log: true,
  });

  console.log("部署完成！");
  console.log("工厂合约地址:", factoryAddress);
  console.log("实现合约地址:", implementationAddress);
};

module.exports.tags = ["deployFactory"]; 
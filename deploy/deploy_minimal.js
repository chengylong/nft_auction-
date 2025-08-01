// 加载环境变量
require('dotenv').config();

const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("process.env.PRIVATE_KEY:",process.env.PRIVATE_KEY)
  // 检查环境变量
  if (!process.env.PRIVATE_KEY) {
    throw new Error("PRIVATE_KEY 环境变量未设置！请在 .env 文件中配置你的私钥");
  }
  
  // 检查私钥格式
  if (process.env.PRIVATE_KEY.startsWith("0x")) {
    throw new Error("私钥不应该包含 0x 前缀！请移除 0x 前缀");
  }
  
  if (process.env.PRIVATE_KEY.length !== 64) {
    throw new Error("私钥长度不正确！应该是64个字符");
  }
  
  const [deployer] = await ethers.getSigners();
  
  if (!deployer || !deployer.address) {
    throw new Error("无法获取部署账户！请检查私钥配置");
  }
  
  console.log("部署账户:", deployer.address);
  
  try {
    const balance = await deployer.provider.getBalance(deployer.address);
    console.log("账户余额:", ethers.formatEther(balance), "ETH");
    
    if (balance === 0n) {
      console.log("⚠️ 警告: 账户余额为0，无法部署合约");
      console.log("请访问 https://sepoliafaucet.com/ 获取测试币");
      return;
    }
  } catch (error) {
    console.log("⚠️ 无法获取账户余额:", error.message);
  }

  // 检查网络
  const network = await ethers.provider.getNetwork();
  console.log("当前网络:", network.name, "Chain ID:", network.chainId);

  // 只部署核心合约
  console.log("\n=== 部署核心合约（最小化） ===");
  
  // 1. 部署工厂合约（最重要）
  console.log("1. 部署工厂合约...");
  const NftAuctionFactory = await ethers.getContractFactory("NftAuctionFactory");
  const factory = await NftAuctionFactory.deploy();
  await factory.waitForDeployment();
  const factoryAddress = await factory.getAddress();
  console.log("✅ 工厂合约地址:", factoryAddress);

  // 2. 部署 NFT 合约
  console.log("2. 部署NFT合约...");
  const TestERC721 = await ethers.getContractFactory("TestERC721");
  const testERC721 = await TestERC721.deploy();
  await testERC721.waitForDeployment();
  const testERC721Address = await testERC721.getAddress();
  console.log("✅ NFT合约地址:", testERC721Address);

  // 保存部署信息
  const deploymentInfo = {
    network: network.name,
    chainId: network.chainId.toString(), // 转换为字符串
    deployer: deployer.address,
    contracts: {
      factory: factoryAddress,
      testERC721: testERC721Address
    },
    deploymentTime: new Date().toISOString(),
    note: "最小化部署 - 只包含核心合约"
  };

  const deploymentPath = path.resolve(__dirname, `../deployments/${network.name}_minimal_deployment.json`);
  fs.mkdirSync(path.dirname(deploymentPath), { recursive: true });
  fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));

  console.log("\n=== 最小化部署完成 ===");
  console.log("部署信息已保存到:", deploymentPath);
  console.log("\n核心合约地址:");
  console.log("工厂合约:", factoryAddress);
  console.log("NFT合约:", testERC721Address);
  console.log("\n💡 提示: 你可以稍后使用这些地址进行交互测试");

  // 验证合约（如果网络支持）
  if (network.name !== "hardhat") {
    console.log("\n=== 开始验证合约 ===");
    try {
      console.log("验证工厂合约...");
      await hre.run("verify:verify", {
        address: factoryAddress,
        constructorArguments: [],
      });

      console.log("验证NFT合约...");
      await hre.run("verify:verify", {
        address: testERC721Address,
        constructorArguments: [],
      });

      console.log("✅ 核心合约验证完成！");
    } catch (error) {
      console.log("⚠️ 合约验证失败:", error.message);
    }
  }
}

main()
  .then(() => {
    console.log("最小化部署脚本执行完成！");
    process.exit(0);
  })
  .catch((error) => {
    console.error("部署失败:", error);
    process.exit(1);
  }); 
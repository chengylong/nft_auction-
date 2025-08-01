// 加载环境变量
require('dotenv').config();

const { ethers } = require("hardhat");

async function main() {
  console.log("=== 配置检查 ===");
  
  // 检查环境变量
  console.log("\n1. 环境变量检查:");
  console.log("PRIVATE_KEY:", process.env.PRIVATE_KEY ? "已设置" : "未设置");
  console.log("SEPOLIA_URL:", process.env.SEPOLIA_URL || "使用默认值");
  
  if (process.env.PRIVATE_KEY) {
    console.log("私钥长度:", process.env.PRIVATE_KEY.length);
    console.log("私钥格式:", process.env.PRIVATE_KEY.startsWith("0x") ? "包含0x前缀" : "正确格式");
  }
  
  // 检查网络连接
  console.log("\n2. 网络连接检查:");
  try {
    const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_URL || "https://ethereum-sepolia-rpc.publicnode.com");
    const network = await provider.getNetwork();
    console.log("网络名称:", network.name);
    console.log("Chain ID:", network.chainId);
    console.log("✅ 网络连接成功");
  } catch (error) {
    console.log("❌ 网络连接失败:", error.message);
  }
  
  // 检查账户
  console.log("\n3. 账户检查:");
  try {
    const [deployer] = await ethers.getSigners();
    console.log("部署账户地址:", deployer.address);
    console.log("✅ 账户获取成功");
    
    // 检查余额
    const balance = await deployer.provider.getBalance(deployer.address);
    console.log("账户余额:", ethers.formatEther(balance), "ETH");
    
    if (balance === 0n) {
      console.log("⚠️ 警告: 账户余额为0，无法部署合约");
    } else {
      console.log("✅ 账户有足够余额进行部署");
    }
  } catch (error) {
    console.log("❌ 账户获取失败:", error.message);
  }
  
  console.log("\n=== 检查完成 ===");
}

main()
  .then(() => {
    console.log("配置检查完成！");
    process.exit(0);
  })
  .catch((error) => {
    console.error("检查失败:", error);
    process.exit(1);
  }); 
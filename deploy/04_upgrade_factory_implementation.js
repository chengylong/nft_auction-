const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

// 加载环境变量
require('dotenv').config();

async function main() {
  console.log("=== 工厂合约实现升级脚本 ===\n");
  
  // 读取部署信息
  const deploymentPath = path.resolve(__dirname, `../deployments/sepolia_minimal_deployment.json`);
  if (!fs.existsSync(deploymentPath)) {
    console.log("❌ 部署信息文件不存在，请先运行部署脚本");
    return;
  }
  
  const deploymentInfo = JSON.parse(fs.readFileSync(deploymentPath, "utf-8"));
  console.log("📋 使用部署信息:", deploymentInfo.network);
  
  // 获取账户
  const [deployer] = await ethers.getSigners();
  console.log("👤 部署账户:", deployer.address);
  
  // 检查账户余额
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("💰 账户余额:", ethers.formatEther(balance), "ETH");
  
  if (balance < ethers.parseEther("0.01")) {
    console.log("❌ 余额不足，至少需要0.01 ETH");
    return;
  }
  
  console.log("\n=== 第一步：部署新的工厂实现合约 ===\n");
  
  // 1. 部署新的工厂实现合约
  console.log("1️⃣ 部署新的工厂实现合约");
  let newFactoryImplementation;
  try {
    const NftAuctionFactory = await ethers.getContractFactory("NftAuctionFactory");
    newFactoryImplementation = await NftAuctionFactory.deploy();
    await newFactoryImplementation.waitForDeployment();
    
    const newFactoryAddress = await newFactoryImplementation.getAddress();
    console.log("✅ 新工厂实现合约部署成功");
    console.log("🔗 新工厂地址:", newFactoryAddress);
    console.log("🔗 在Etherscan查看: https://sepolia.etherscan.io/address/" + newFactoryAddress);
  } catch (error) {
    console.log("❌ 新工厂实现合约部署失败:", error.message);
    return;
  }
  
  console.log("\n=== 第二步：获取当前工厂合约 ===\n");
  
  // 2. 获取当前工厂合约实例
  const currentFactoryAddress = deploymentInfo.contracts.factory;
  console.log("🏭 当前工厂地址:", currentFactoryAddress);
  
  try {
    const currentFactory = await ethers.getContractAt("NftAuctionFactory", currentFactoryAddress);
    console.log("✅ 成功连接到当前工厂合约");
    
    // 检查当前工厂合约的所有者
    try {
      const owner = await currentFactory.owner();
      console.log("👑 当前工厂所有者:", owner);
      
      if (owner.toLowerCase() !== deployer.address.toLowerCase()) {
        console.log("❌ 你不是当前工厂合约的所有者，无法升级");
        return;
      }
    } catch (error) {
      console.log("ℹ️ 当前工厂合约没有owner方法，可能不是可升级合约");
    }
  } catch (error) {
    console.log("❌ 无法连接到当前工厂合约:", error.message);
    return;
  }
  
  console.log("\n=== 第三步：升级工厂合约实现 ===\n");
  
  // 3. 升级工厂合约实现
  console.log("3️⃣ 升级工厂合约实现");
  try {
    const newFactoryAddress = await newFactoryImplementation.getAddress();
    
    // 注意：这里需要根据你的实际合约结构来调用升级方法
    // 如果当前工厂是代理合约，需要调用代理合约的升级方法
    // 如果当前工厂是普通合约，需要部署新的代理合约
    
    console.log("⚠️ 注意：当前工厂合约可能不是代理合约");
    console.log("💡 建议：");
    console.log("   1. 如果当前工厂是代理合约，调用 upgradeTo(newFactoryAddress)");
    console.log("   2. 如果当前工厂是普通合约，需要重新部署代理合约");
    console.log("   3. 或者直接使用新的工厂合约地址");
    
    // 这里提供一个通用的升级示例（需要根据实际情况调整）
    /*
    const proxyFactory = await ethers.getContractAt("NftAuctionFactoryProxy", currentFactoryAddress);
    const upgradeTx = await proxyFactory.upgradeTo(newFactoryAddress);
    await upgradeTx.wait();
    console.log("✅ 工厂合约升级成功");
    */
    
  } catch (error) {
    console.log("❌ 工厂合约升级失败:", error.message);
    console.log("💡 这可能是因为当前工厂不是代理合约");
  }
  
  console.log("\n=== 第四步：更新部署信息 ===\n");
  
  // 4. 更新部署信息
  console.log("4️⃣ 更新部署信息");
  try {
    const newFactoryAddress = await newFactoryImplementation.getAddress();
    
    // 创建新的部署信息
    const newDeploymentInfo = {
      ...deploymentInfo,
      contracts: {
        ...deploymentInfo.contracts,
        factory: newFactoryAddress,
        factoryImplementation: newFactoryAddress
      },
      upgradeInfo: {
        timestamp: new Date().toISOString(),
        oldFactory: currentFactoryAddress,
        newFactory: newFactoryAddress,
        reason: "Factory implementation upgrade"
      }
    };
    
    // 保存新的部署信息
    const newDeploymentPath = path.resolve(__dirname, `../deployments/sepolia_upgraded_deployment.json`);
    fs.writeFileSync(newDeploymentPath, JSON.stringify(newDeploymentInfo, null, 2));
    
    console.log("✅ 部署信息已更新");
    console.log("📁 新部署信息文件:", newDeploymentPath);
    
  } catch (error) {
    console.log("❌ 更新部署信息失败:", error.message);
  }
  
  console.log("\n=== 第五步：验证升级结果 ===\n");
  
  // 5. 验证升级结果
  console.log("5️⃣ 验证升级结果");
  try {
    const newFactoryAddress = await newFactoryImplementation.getAddress();
    const newFactory = await ethers.getContractAt("NftAuctionFactory", newFactoryAddress);
    
    // 测试基本功能
    const auctions = await newFactory.getAuctions();
    console.log("✅ 新工厂合约基本功能正常");
    console.log("📊 当前拍卖数量:", auctions.length);
    
  } catch (error) {
    console.log("❌ 新工厂合约验证失败:", error.message);
  }
  
  console.log("\n=== 升级完成 ===");
  console.log("🎯 工厂合约实现升级脚本执行完成");
  console.log("🔗 新工厂地址:", await newFactoryImplementation.getAddress());
  console.log("🔗 在Etherscan查看: https://sepolia.etherscan.io/address/" + await newFactoryImplementation.getAddress());
  
  console.log("\n💡 下一步:");
  console.log("   - 使用新的工厂合约地址进行测试");
  console.log("   - 运行 basic_test.js 验证功能");
  console.log("   - 如果需要，更新其他脚本中的工厂地址");
}

main()
  .then(() => {
    console.log("工厂合约实现升级脚本执行完成！");
    process.exit(0);
  })
  .catch((error) => {
    console.error("升级失败:", error);
    process.exit(1);
  }); 
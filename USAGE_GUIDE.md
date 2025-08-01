# NFT拍卖系统使用指南

## 🎯 系统概述

你的NFT拍卖系统已经成功部署到Sepolia测试网，包含以下核心功能：

- **NFT铸造**: 创建新的NFT
- **拍卖创建**: 将NFT放入拍卖
- **拍卖管理**: 查看和管理拍卖
- **工厂模式**: 统一管理所有拍卖

## 📍 合约地址

- **工厂合约**: `0x24DF69C83641d6596F1C10C80A0C8a24A439baaC`
- **NFT合约**: `0xeb45106236780A13f8aEEbEe6db4806dfc313cf0`
- **网络**: Sepolia测试网

## 🚀 使用方法

### 方法1: 命令行脚本

#### 1. 运行完整拍卖流程演示（推荐）
```bash
npx hardhat run scripts/full_auction_demo.js --network sepolia
```

#### 2. 运行使用指南脚本
```bash
npx hardhat run scripts/contract_usage.js --network sepolia
```

#### 3. 运行交互测试
```bash
npx hardhat run scripts/interact_minimal.js --network sepolia
```

#### 4. 结束拍卖（如果需要）
```bash
npx hardhat run scripts/end_auction.js --network sepolia
```

### 方法2: Web界面

#### 1. 打开Web界面
在浏览器中打开 `web/index.html` 文件

#### 2. 连接MetaMask钱包
- 确保MetaMask已安装
- 切换到Sepolia测试网
- 点击"连接MetaMask"按钮

#### 3. 使用功能
- **铸造NFT**: 输入NFT ID，点击铸造
- **创建拍卖**: 设置拍卖参数，创建拍卖
- **查看拍卖**: 获取所有拍卖列表
- **查看NFT**: 查询NFT的所有者

### 方法3: 编程调用

#### 1. 初始化合约
```javascript
const { ethers } = require("hardhat");

// 合约地址
const FACTORY_ADDRESS = "0x24DF69C83641d6596F1C10C80A0C8a24A439baaC";
const NFT_ADDRESS = "0xeb45106236780A13f8aEEbEe6db4806dfc313cf0";

// 获取合约实例
const factory = await ethers.getContractAt("NftAuctionFactory", FACTORY_ADDRESS);
const nft = await ethers.getContractAt("TestERC721", NFT_ADDRESS);
```

#### 2. 铸造NFT
```javascript
// 铸造NFT给指定地址
await nft.mint(userAddress, tokenId);
```

#### 3. 授权NFT
```javascript
// 授权工厂合约操作NFT
await nft.setApprovalForAll(FACTORY_ADDRESS, true);
```

#### 4. 创建拍卖
```javascript
// 创建拍卖
const auctionAddress = await factory.createAuction(
    300, // 持续时间（秒）
    ethers.parseEther("0.001"), // 起拍价（ETH）
    NFT_ADDRESS, // NFT合约地址
    tokenId // NFT ID
);
```

#### 5. 查看拍卖
```javascript
// 获取所有拍卖
const auctions = await factory.getAuctions();

// 根据tokenId获取拍卖
const auction = await factory.getAuction(tokenId);
```

## 🔧 核心功能详解

### 1. NFT铸造
- **功能**: 创建新的NFT
- **参数**: 接收地址、NFT ID
- **权限**: 任何人都可以铸造

### 2. 拍卖创建
- **功能**: 将NFT放入拍卖
- **流程**: 
  1. 铸造NFT
  2. 授权工厂合约
  3. 创建拍卖
  4. NFT自动转移到拍卖合约

### 3. 竞拍流程
- **参与竞拍**: `auction.placeBid(auctionId, amount, tokenAddress, { value: ethAmount })`
- **竞拍规则**: 
  - 出价必须高于当前最高出价
  - 出价必须高于起拍价
  - 前一个竞拍者的ETH会被退还
- **竞拍示例**:
  ```javascript
  // ETH竞拍
  await auction.placeBid(0, 0, ethers.ZeroAddress, { value: ethers.parseEther("0.002") });
  ```

### 4. 拍卖结束
- **自动结束**: 拍卖时间到期后自动结束
- **手动结束**: `auction.endAuction(auctionId)`
- **结束流程**:
  1. 检查拍卖是否已到期
  2. 将NFT转移给最高出价者
  3. 将ETH转移给卖家

### 5. 拍卖管理
- **查看所有拍卖**: `factory.getAuctions()`
- **根据ID查询**: `factory.getAuction(tokenId)`
- **拍卖信息**: 包含卖家、起拍价、持续时间、最高出价者等

## 🌐 在Etherscan查看

- **工厂合约**: https://sepolia.etherscan.io/address/0x24DF69C83641d6596F1C10C80A0C8a24A439baaC
- **NFT合约**: https://sepolia.etherscan.io/address/0xeb45106236780A13f8aEEbEe6db4806dfc313cf0

## 💡 使用建议

### 1. 测试流程
1. 先运行使用指南脚本了解功能
2. 使用Web界面进行交互测试
3. 在Etherscan查看交易记录

### 2. 注意事项
- 确保MetaMask连接到Sepolia测试网
- 确保账户有足够的测试币
- 创建拍卖前需要先授权NFT

### 3. 扩展功能
- 可以添加竞价功能（需要部署价格预言机）
- 可以添加拍卖结束功能
- 可以开发更完整的Web界面

## 🛠️ 故障排除

### 常见问题

1. **连接失败**
   - 检查MetaMask是否安装
   - 确保网络是Sepolia测试网

2. **交易失败**
   - 检查账户余额
   - 检查Gas费用设置

3. **合约调用失败**
   - 检查合约地址是否正确
   - 检查函数参数格式

### 获取帮助

- 查看Etherscan交易记录
- 检查Hardhat错误日志
- 运行配置检查脚本

## 📈 下一步发展

1. **添加竞价功能**
2. **实现拍卖结束逻辑**
3. **开发完整的前端界面**
4. **添加更多NFT标准支持**
5. **部署到主网**

---

🎉 **恭喜！你的NFT拍卖系统已经成功运行在Sepolia测试网上！** 
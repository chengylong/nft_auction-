# NFT拍卖系统部署指南

## 准备工作

### 1. 安装依赖
```bash
npm install
```

### 2. 配置环境变量
创建 `.env` 文件并配置以下变量：

```env
# 必需配置
PRIVATE_KEY=your_private_key_here_without_0x_prefix

# Sepolia测试网配置
SEPOLIA_URL=https://ethereum-sepolia-rpc.publicnode.com

# 可选配置（用于合约验证）
ETHERSCAN_API_KEY=your_etherscan_api_key_optional
```

**说明**：
- `PRIVATE_KEY`: 你的钱包私钥（不要包含0x前缀）
- `SEPOLIA_URL`: Sepolia测试网的RPC URL
- `ETHERSCAN_API_KEY`: 可选，用于在Etherscan上验证合约

### 3. 获取测试网ETH
- **Sepolia**: 访问 [Sepolia Faucet](https://sepoliafaucet.com/)

## 部署步骤

### 1. 编译合约
```bash
npx hardhat compile
```

### 2. 部署到测试网

#### 最小化部署（推荐，节省Gas）
```bash
npx hardhat run deploy/deploy_minimal.js --network sepolia
```

#### 完整部署（包含所有合约）
```bash
npx hardhat run deploy/deploy_testnet.js --network sepolia
```

### 3. 运行交互测试

#### 最小化交互测试
```bash
npx hardhat run scripts/interact_minimal.js --network sepolia
```

#### 完整交互测试
```bash
npx hardhat run scripts/interact_testnet.js --network sepolia
```

## 部署信息

部署完成后，合约地址会保存在 `deployments/` 目录下，文件名格式为 `{network}_deployment.json`。

### 合约地址示例
```json
{
  "network": "sepolia",
  "chainId": 11155111,
  "deployer": "0x...",
  "contracts": {
    "testERC20": "0x...",
    "priceFeedEth": "0x...",
    "priceFeedUSDC": "0x...",
    "testERC721": "0x...",
    "factory": "0x..."
  },
  "deploymentTime": "2024-01-01T00:00:00.000Z"
}
```

## 验证合约

部署脚本会自动验证合约，如果验证失败，可以手动验证：

```bash
npx hardhat verify --network sepolia 0x合约地址
```

## 测试网信息

| 网络 | RPC URL | Chain ID | 区块浏览器 |
|------|---------|----------|------------|
| Sepolia | https://ethereum-sepolia-rpc.publicnode.com | 11155111 | https://sepolia.etherscan.io |

## 常见问题

### 1. 私钥安全
- 永远不要将私钥提交到代码仓库
- 使用 `.env` 文件存储敏感信息
- 确保 `.env` 文件已添加到 `.gitignore`

### 2. Gas费用
- **最小化部署**: 只需要约 0.01-0.02 ETH
- **完整部署**: 需要约 0.05-0.1 ETH
- 确保账户有足够的测试网ETH
- 如果Gas不够，建议使用最小化部署

### 3. 合约验证
- 如果自动验证失败，检查API Key是否正确
- 手动验证时确保使用正确的构造函数参数

### 4. 网络连接
- 确保RPC URL正确且可访问
- 检查网络连接是否稳定

## 下一步

部署完成后，你可以：

1. 在区块浏览器上查看合约
2. 使用交互脚本测试功能
3. 开发前端界面与合约交互
4. 部署到主网（需要更多测试和审计）

## 支持

如果遇到问题，请检查：
1. 环境变量配置是否正确
2. 网络连接是否正常
3. 账户余额是否充足
4. 合约代码是否有错误 
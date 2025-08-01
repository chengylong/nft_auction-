# NFT拍卖工厂合约架构

## 概述

本项目重新设计了NFT拍卖系统，使用代理模式来支持合约升级。新的架构包含以下核心组件：

### 核心合约

1. **NftAuction.sol** - 可升级的拍卖实现合约
   - 继承 `Initializable` 和 `ERC721Holder`
   - 包含 `initialize()` 方法用于初始化
   - 支持ETH和ERC20代币竞价
   - 集成Chainlink价格预言机

2. **NftAuctionV2.sol** - 升级版本的拍卖合约
   - 继承自 `NftAuction`
   - 可以添加新功能而不影响现有数据

3. **NftAuctionFactory.sol** - 工厂合约
   - 使用OpenZeppelin的 `Clones` 库创建代理合约
   - 支持批量创建拍卖
   - 管理所有拍卖实例
   - 支持升级实现合约

## 架构优势

### 1. 可升级性
- 使用代理模式，可以升级拍卖合约逻辑而不丢失数据
- 所有拍卖实例共享同一个实现合约
- 升级一次，所有实例自动获得新功能

### 2. 成本效益
- 使用 `Clones` 库创建代理合约，gas成本极低
- 多个拍卖实例共享同一个实现合约
- 批量创建功能进一步降低部署成本

### 3. 管理便利
- 工厂合约统一管理所有拍卖实例
- 支持按ID、地址查询拍卖
- 提供范围查询和验证功能

## 部署流程

### 1. 部署实现合约和工厂合约
```bash
npx hardhat run deploy/03_deploy_factory.js --network <network>
```

### 2. 升级实现合约（可选）
```bash
npx hardhat run deploy/04_upgrade_factory_implementation.js --network <network>
```

## 使用方法

### 创建拍卖
```javascript
// 创建单个拍卖
const [auctionAddress, auctionId] = await factory.createAuction();

// 批量创建拍卖
const [auctionAddresses, auctionIds] = await factory.createMultipleAuctions(5);
```

### 查询拍卖
```javascript
// 获取所有拍卖
const allAuctions = await factory.getAllAuctions();

// 根据ID获取拍卖
const auction = await factory.getAuctionById(0);

// 根据地址获取拍卖ID
const auctionId = await factory.getAuctionIdByAddress(auctionAddress);

// 验证拍卖地址
const isValid = await factory.isValidAuction(auctionAddress);
```

### 升级实现合约
```javascript
// 只有工厂合约所有者可以升级
await factory.updateImplementation(newImplementationAddress);
```

## 测试

运行工厂合约测试：
```bash
npx hardhat test test/factory_test.js
```

## 文件结构

```
contracts/
├── NftAuction.sol          # 可升级的拍卖实现合约
├── NftAuctionV2.sol        # 升级版本的拍卖合约
├── NftAuctionFactory.sol   # 工厂合约
└── ...

deploy/
├── 01_deploy_nft.js        # 原始代理部署脚本
├── 02_upgrade_nft.js       # 原始升级脚本
├── 03_deploy_factory.js    # 新工厂部署脚本
└── 04_upgrade_factory_implementation.js  # 工厂实现升级脚本

test/
├── factory_test.js         # 工厂合约测试
└── ...
```

## 重要注意事项

1. **初始化**: 通过工厂创建的代理合约需要调用 `initialize()` 方法来初始化
2. **权限管理**: 只有工厂合约所有者可以升级实现合约
3. **数据持久性**: 升级实现合约不会影响现有拍卖的数据
4. **Gas优化**: 使用批量创建功能可以显著降低部署成本

## 与原始架构的区别

| 特性 | 原始架构 | 新架构 |
|------|----------|--------|
| 部署方式 | 直接部署 | 代理模式 |
| 升级能力 | 无 | 支持升级 |
| Gas成本 | 高 | 低 |
| 管理便利性 | 分散 | 集中 |
| 数据持久性 | 升级时丢失 | 升级时保留 |

新架构提供了更好的可扩展性、可维护性和成本效益，特别适合需要频繁升级和大量部署的场景。 
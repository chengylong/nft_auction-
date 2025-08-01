const {upgrades,ethers, getNamedAccounts, deployments } = require("hardhat");
const fs = require("fs")
const path = require("path")
// module.exports = async function ( {getNamedAccounts,deployments}){
//     const{save} =deployments
//     const{deployer}= await getNamedAccounts()
//     console.log("部署用户地址：",deployer)
// }

module.exports=async function ({getNamedAccounts,deployments}) {
    const{save}=deployments
    const{deployer} = await getNamedAccounts()
    console.log("部署合约地址：",deployer)
    //读取.cache/proxyNftAuction.json文件
    const storePath = path.resolve(__dirname, "./.cache/proxyNftAuction.json");
       if (!fs.existsSync(storePath)) {
        console.error("缓存文件不存在：", storePath);
        return;
    }
    const storeData = fs.readFileSync(storePath, "utf-8");
    const { proxyAddress, implAddress, abi } = JSON.parse(storeData);

       // 验证 proxyAddress 是否存在
    if (!proxyAddress) {
        console.error("代理地址不存在");
        return;
    }
        console.log("代理地址：", proxyAddress);


    // 升级版的业务合约
  const NftAuctionV2 = await ethers.getContractFactory("NftAuctionV2")

    // 升级代理合约
  const nftAuctionProxyV2 = await upgrades.upgradeProxy(proxyAddress, NftAuctionV2)
  await nftAuctionProxyV2.waitForDeployment()
  const proxyAddressV2 = await nftAuctionProxyV2.getAddress()

  
   await save("NftAuctionProxyV2", {
    abi,
    address: proxyAddressV2,
  })
    
}
module.exports.tags = ["upgradeNftAuction"]
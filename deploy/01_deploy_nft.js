module.exports.tags = ["nft"];
const {deployments,upgrades,ethers } = require("hardhat");
const fs = require("fs");
const path =require("path");

// deploy/00_deploy_my_contract.js
module.exports = async ({getNamedAccounts, deployments}) => {
  const {save} = deployments;
  const {deployer} = await getNamedAccounts();
  console.log("部署用户地址:",deployer);
  const NftAuction = await ethers.getContractFactory("NftAuction")

  //通过代理部署合约
//   const nftAuctionProxy = await upgrades.deployProxy(
//     NftAuction,[
//             // "0x00000000000000000000000000",
//             // 100*1000,
//             // ethers.parseEther("0.00000000000000001"),
//             // ethers.ZeroAddress,
//             // 1
//         ],{
//                 initializer:"initialize"
//             }
            
//     );
//     await nftAuctionProxy.waitForDeployment();
    
    /** @type {import('ethers').Contract} */
     const nftAuctionProxy = await upgrades.deployProxy(NftAuction,[
            // "0x00000000000000000000000000",
            // 100*1000,
            // ethers.parseEther("0.00000000000000001"),
            // ethers.ZeroAddress,
            // 1
        ],{
                initializer:"initialize"
            }
            
    );
    await nftAuctionProxy.waitForDeployment();
    const proxyAddress = await nftAuctionProxy.getAddress()
    console.log("代理合约地址：",proxyAddress)
    const implementationAddress =await upgrades.erc1967.getImplementationAddress(proxyAddress)
    console.log("实现合约地址：", implementationAddress)
    const storagePath = path.resolve(__dirname,"./.cache/proxyNftAuction.json");
    fs.writeFileSync(
      storagePath,
      JSON.stringify({
        proxyAddress,
        implementationAddress,
         abi:NftAuction.interface.format("json"),
      })
    );

    await save("NftAuctionProxy",{
      abi:NftAuction.interface.format("json"),
      address:proxyAddress,
      args:[],
      log:true,
    })

  
//   await deploy('MyContract', {
//     from: deployer,
//     args: ['Hello'],
//     log: true,
//   });
};
module.exports.tags = ['depolyNftAuction'];
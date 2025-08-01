const { ethers } = require("hardhat")
const { expect } = require("chai")

describe("Test NFT Auction Factory", async function () {
    it("Should test auction factory", async function () {
        await main();
    });
})

async function main() {
    const [signer, buyer1, buyer2] = await ethers.getSigners()
    console.log("signer:", signer.address);
    console.log("buyer1:", buyer1.address);
    console.log("buyer2:", buyer2.address);

    // 1. 部署工厂合约
    const NftAuctionFactory = await ethers.getContractFactory("NftAuctionFactory");
    const factory = await NftAuctionFactory.deploy();
    await factory.waitForDeployment();
    console.log("工厂合约地址:", await factory.getAddress());

    // 2. 部署测试代币
    const TestERC20 = await ethers.getContractFactory("TestERC20");
    const testERC20 = await TestERC20.deploy();
    await testERC20.waitForDeployment();
    const usdcAddress = await testERC20.getAddress();
    console.log("USDC地址:", usdcAddress);
    
    // 给买家转账
    let tx = await testERC20.connect(signer).transfer(buyer2, ethers.parseEther("1000"))
    await tx.wait()

    // 3. 部署价格预言机
    const AggregatorV3 = await ethers.getContractFactory("AggreagatorV3")
    // ETH 价格预言机：1 ETH = 10000 USD
    const priceFeedEth = await AggregatorV3.deploy(ethers.parseEther("10000"))
    await priceFeedEth.waitForDeployment()
    const priceFeedEthAddress = await priceFeedEth.getAddress()
    console.log("ETH价格预言机:", priceFeedEthAddress)
    
    // USDC 价格预言机：1 USDC = 1 USD
    const priceFeedUSDC = await AggregatorV3.deploy(ethers.parseEther("1"))
    await priceFeedUSDC.waitForDeployment()
    const priceFeedUSDCAddress = await priceFeedUSDC.getAddress()
    console.log("USDC价格预言机:", priceFeedUSDCAddress)

    // 4. 部署 NFT 合约
    const TestERC721 = await ethers.getContractFactory("TestERC721");
    const testERC721 = await TestERC721.deploy();
    await testERC721.waitForDeployment();
    const testERC721Address = await testERC721.getAddress();
    console.log("NFT合约地址:", testERC721Address);

    // 铸造 NFT
    for (let i = 0; i < 10; i++) {
        await testERC721.mint(signer.address, i + 1);
    }

    const tokenId = 1;    

    // 5. 先授权NFT给工厂合约（因为工厂合约会创建拍卖并转移NFT）
    console.log("\n=== 授权NFT给工厂合约 ===");
    await testERC721.connect(signer).setApprovalForAll(await factory.getAddress(), true);
    console.log("NFT授权完成");

   // 6. 通过工厂创建拍卖合约
    console.log("\n=== 通过工厂创建拍卖合约 ===");
    const createAuctionTx = await factory.createAuction(
        10, // duration
        ethers.parseEther("0.01"), // startPrice
        testERC721Address, // nftContractAddress
        tokenId // tokenId
    );
    const createAuctionReceipt = await createAuctionTx.wait();
    
    // 从工厂合约获取最新创建的拍卖地址
    const auctionsList = await factory.getAuctions();
    const auctionAddress = auctionsList[auctionsList.length - 1];
    console.log("拍卖合约地址:", auctionAddress);

    // 7. 获取拍卖合约实例
    const auction = await ethers.getContractAt("NftAuction", auctionAddress);
    
    // 8. 设置价格预言机
    await auction.setPriceFeed(ethers.ZeroAddress, priceFeedEthAddress);
    await auction.setPriceFeed(usdcAddress, priceFeedUSDCAddress);

    // 9. 拍卖已经在工厂创建时设置好了，这里不需要再创建
    console.log("拍卖已在工厂创建时设置完成");

    console.log("拍卖创建成功！");

    // 10. 参与竞价
    console.log("\n=== 参与竞价 ===");
    


    // ETH 竞价
    await auction.connect(buyer1).placeBid(0, 0, ethers.ZeroAddress, { value: ethers.parseEther("0.10") });
    console.log("ETH竞价成功");

    // USDC 竞价
    await testERC20.connect(buyer2).approve(auctionAddress, ethers.MaxUint256);
    await auction.connect(buyer2).placeBid(0, ethers.parseEther("101"), usdcAddress);
    console.log("USDC竞价成功");

    // 11. 等待拍卖结束
    console.log("\n=== 等待拍卖结束 ===");
    await new Promise((resolve) => setTimeout(resolve, 10 * 1000));

    // 12. 结束拍卖
    await auction.endAuction(0);
    console.log("拍卖结束");

    // 13. 验证结果
    const auctionResult = await auction.auctions(0);
    console.log("拍卖结果:", {
        seller: auctionResult.seller,
        highestBidder: auctionResult.hightestBidder,
        highestBid: ethers.formatEther(auctionResult.highestBid),
        ended: auctionResult.ended
    });

    expect(auctionResult.hightestBidder).to.equal(buyer2.address);
    expect(auctionResult.highestBid).to.equal(ethers.parseEther("101"));

    // 验证 NFT 所有权
    const owner = await testERC721.ownerOf(tokenId);
    console.log("NFT新所有者:", owner);
    expect(owner).to.equal(buyer2.address);

    // 14. 验证工厂合约功能
    console.log("\n=== 验证工厂功能 ===");
    const allAuctions = await factory.getAuctions();
    console.log("所有拍卖地址:", allAuctions);
    
    const auctionByTokenId = await factory.getAuction(tokenId);
    console.log("通过tokenId获取拍卖:", auctionByTokenId);
    
    expect(allAuctions.length).to.equal(1);
    expect(auctionByTokenId).to.equal(auctionAddress);

    console.log("\n=== 测试完成 ===");
}

// 如果直接运行此文件
if (require.main === module) {
    main()
        .then(() => {
            console.log("测试完成！");
            process.exit(0);
        })
        .catch((error) => {
            console.error("测试失败:", error);
            process.exit(1);
        });
}
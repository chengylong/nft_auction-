const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("NftAuctionFactory", function () {
  let factory;
  let implementation;
  let owner;
  let user1;
  let user2;

  beforeEach(async function () {
    [owner, user1, user2] = await ethers.getSigners();

    // 部署实现合约
    const NftAuction = await ethers.getContractFactory("NftAuction");
    implementation = await NftAuction.deploy();
    await implementation.waitForDeployment();
    const implementationAddress = await implementation.getAddress();

    // 部署工厂合约
    const NftAuctionFactory = await ethers.getContractFactory("NftAuctionFactory");
    factory = await NftAuctionFactory.deploy(implementationAddress);
    await factory.waitForDeployment();
  });

  describe("部署", function () {
    it("应该正确设置实现合约地址", async function () {
      const implAddress = await factory.implementation();
      const expectedAddress = await implementation.getAddress();
      expect(implAddress).to.equal(expectedAddress);
    });

    it("应该将部署者设为所有者", async function () {
      const factoryOwner = await factory.owner();
      expect(factoryOwner).to.equal(owner.address);
    });
  });

  describe("创建拍卖", function () {
    it("应该能够创建单个拍卖", async function () {
      const tx = await factory.connect(user1).createAuction();
      const receipt = await tx.wait();
      
      // 检查事件
      const event = receipt.logs.find(log => {
        try {
          const parsed = factory.interface.parseLog(log);
          return parsed.name === "AuctionCreated";
        } catch {
          return false;
        }
      });
      
      expect(event).to.not.be.undefined;
      
      // 检查拍卖数量
      const count = await factory.getAuctionCount();
      expect(count).to.equal(1);
      
      // 获取创建的拍卖地址
      const [auctionAddress, auctionId] = await factory.connect(user1).createAuction.staticCall();
      expect(auctionId).to.equal(1);
    });

    it("应该能够批量创建拍卖", async function () {
      const count = 3;
      const tx = await factory.connect(user1).createMultipleAuctions(count);
      const receipt = await tx.wait();
      
      // 检查事件数量
      const events = receipt.logs.filter(log => {
        try {
          const parsed = factory.interface.parseLog(log);
          return parsed.name === "AuctionCreated";
        } catch {
          return false;
        }
      });
      
      expect(events.length).to.equal(count);
      
      // 检查拍卖数量
      const totalCount = await factory.getAuctionCount();
      expect(totalCount).to.equal(count);
    });

    it("应该限制批量创建的数量", async function () {
      await expect(factory.connect(user1).createMultipleAuctions(0)).to.be.revertedWith("Invalid count (1-100)");
      await expect(factory.connect(user1).createMultipleAuctions(101)).to.be.revertedWith("Invalid count (1-100)");
    });
  });

  describe("查询功能", function () {
    beforeEach(async function () {
      // 创建一些拍卖
      await factory.connect(user1).createAuction();
      await factory.connect(user2).createAuction();
      await factory.connect(user1).createAuction();
    });

    it("应该能够获取所有拍卖", async function () {
      const allAuctions = await factory.getAllAuctions();
      expect(allAuctions.length).to.equal(3);
    });

    it("应该能够根据ID获取拍卖", async function () {
      const auction0 = await factory.getAuctionById(0);
      const auction1 = await factory.getAuctionById(1);
      const auction2 = await factory.getAuctionById(2);
      
      expect(auction0).to.not.equal(ethers.ZeroAddress);
      expect(auction1).to.not.equal(ethers.ZeroAddress);
      expect(auction2).to.not.equal(ethers.ZeroAddress);
      expect(auction0).to.not.equal(auction1);
      expect(auction1).to.not.equal(auction2);
    });

    it("应该能够根据地址获取拍卖ID", async function () {
      const allAuctions = await factory.getAllAuctions();
      const auctionId0 = await factory.getAuctionIdByAddress(allAuctions[0]);
      const auctionId1 = await factory.getAuctionIdByAddress(allAuctions[1]);
      
      expect(auctionId0).to.equal(0);
      expect(auctionId1).to.equal(1);
    });

    it("应该能够获取指定范围的拍卖", async function () {
      const auctionsInRange = await factory.getAuctionsInRange(0, 1);
      expect(auctionsInRange.length).to.equal(2);
    });

    it("应该能够验证拍卖地址", async function () {
      const allAuctions = await factory.getAllAuctions();
      const isValid = await factory.isValidAuction(allAuctions[0]);
      expect(isValid).to.be.true;
      
      const isInvalid = await factory.isValidAuction(ethers.ZeroAddress);
      expect(isInvalid).to.be.false;
    });
  });

  describe("升级实现合约", function () {
    it("只有所有者能够更新实现合约", async function () {
      const newImplementation = await ethers.getContractFactory("NftAuctionV2");
      const newImpl = await newImplementation.deploy();
      await newImpl.waitForDeployment();
      const newImplAddress = await newImpl.getAddress();
      
      // 非所有者不能更新
      await expect(
        factory.connect(user1).updateImplementation(newImplAddress)
      ).to.be.revertedWithCustomError(factory, "OwnableUnauthorizedAccount");
      
      // 所有者可以更新
      await expect(factory.connect(owner).updateImplementation(newImplAddress))
        .to.emit(factory, "ImplementationUpdated");
    });

    it("不能设置零地址作为实现合约", async function () {
      await expect(
        factory.connect(owner).updateImplementation(ethers.ZeroAddress)
      ).to.be.revertedWith("Invalid implementation address");
    });
  });

  describe("错误处理", function () {
    it("应该正确处理不存在的拍卖ID", async function () {
      await expect(factory.getAuctionById(999)).to.be.revertedWith("Auction does not exist");
    });

    it("应该正确处理无效的地址查询", async function () {
      await expect(factory.getAuctionIdByAddress(ethers.ZeroAddress)).to.be.revertedWith("Auction does not exist");
    });

    it("应该正确处理无效的范围查询", async function () {
      await expect(factory.getAuctionsInRange(5, 3)).to.be.revertedWith("Invalid range");
      await expect(factory.getAuctionsInRange(0, 999)).to.be.revertedWith("Invalid range");
    });
  });
}); 
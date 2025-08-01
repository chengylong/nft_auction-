// SPDX-License-Identifier: MIT
pragma solidity ^0.8;
import "./NftAuction.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/token/ERC721/utils/ERC721Holder.sol";

contract NftAuctionFactory is ERC721Holder {
    address[] public auctions;

    mapping (uint256 tokenId => NftAuction) public auctionMap;

    event AuctionCreated(address indexed auctionAddress,uint256 tokenId);

    // Create a new auction
    function createAuction(
        uint256 duration,
        uint256 startPrice,
        address nftContractAddress,
        uint256 tokenId
    ) external returns (address) {
        // 先转移NFT到工厂合约
        IERC721(nftContractAddress).safeTransferFrom(msg.sender, address(this), tokenId);
        
        NftAuction auction = new NftAuction();
        auction.initialize();
        
        // 授权NFT给拍卖合约
        IERC721(nftContractAddress).approve(address(auction), tokenId);
        
        auction.createAuction(
            duration,
            startPrice,
            nftContractAddress,
            tokenId
        );
        auctions.push(address(auction));
        auctionMap[tokenId] = auction;

        emit AuctionCreated(address(auction), tokenId);
        return address(auction);
    }

    function getAuctions() external view returns (address[] memory) {
        return auctions;
    }

    function getAuction(uint256 tokenId) external view returns (address) {
        address auctionAddress = address(auctionMap[tokenId]);
        require(auctionAddress != address(0), "Auction not found for this tokenId");
        return auctionAddress;
    }
}
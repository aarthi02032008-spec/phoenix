// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract PhoenixEgg is ERC20 {

    // Maximum number of eggs
    uint256 public constant MAX_EGGS = 6;

    // Authorised teammates
    mapping(address => bool) public authorised;

    // Track teammates who have already minted
    mapping(address => bool) public hasMinted;

    // Event emitted after successful minting
    event EggMinted(
        address indexed teammate,
        address indexed recipient
    );

    // Register exactly six teammates during deployment
    constructor(address[6] memory teammates)
        ERC20("Phoenix Egg", "EGG")
    {
        for (uint256 i = 0; i < 6; i++) {

            require(teammates[i] != address(0), "Invalid address");

            require(!authorised[teammates[i]], "Duplicate address");

            authorised[teammates[i]] = true;
        }
    }

    // Mint one egg per authorised teammate
    function mint(address to) public {

        require(authorised[msg.sender], "Not authorised");

        require(!hasMinted[msg.sender], "Already minted");

        require(totalSupply() < MAX_EGGS, "All eggs minted");

        require(to != address(0), "Invalid recipient");

        hasMinted[msg.sender] = true;

        _mint(to, 1);

        emit EggMinted(msg.sender, to);
    }

    // Each token represents one complete egg
    function decimals() public pure override returns (uint8) {
        return 0;
    }
}
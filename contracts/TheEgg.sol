// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract PhoenixEgg is ERC20 {

    uint256 public constant MAX_EGGS = 6;

    mapping(address => bool) public authorised;
    mapping(address => bool) public hasMinted;

    constructor(address[6] memory teammates)
        ERC20("Phoenix Egg", "EGG")
    {
        for (uint256 i = 0; i < 6; i++) {
            require(teammates[i] != address(0), "Invalid address");
            require(!authorised[teammates[i]], "Duplicate address");

            authorised[teammates[i]] = true;
        }
    }

    function mint(address to) public {
        require(authorised[msg.sender], "Not authorised");
        require(!hasMinted[msg.sender], "Already minted");
        require(totalSupply() < MAX_EGGS, "All eggs minted");

        hasMinted[msg.sender] = true;

        _mint(to, 1);
    }

    function decimals() public pure override returns (uint8) {
        return 0;
    }
}
import { expect } from "chai";
import hre from "hardhat";

const { ethers } = await hre.network.create();

describe("PhoenixEgg Contract", function () {

    async function deployPhoenix() {

        const signers = await ethers.getSigners();

        const teammates = signers.slice(0, 6);

        const addresses = await Promise.all(
            teammates.map(person => person.getAddress())
        );

        const phoenix = await ethers.deployContract(
            "PhoenixEgg",
            [addresses]
        );

        return { phoenix, teammates, signers };
    }

    it("Should have the correct token name and symbol", async function () {

        const { phoenix } = await deployPhoenix();

        expect(await phoenix.name()).to.equal("Phoenix Egg");
        expect(await phoenix.symbol()).to.equal("EGG");
        expect(await phoenix.decimals()).to.equal(0);
    });

    it("Should allow all six teammates to mint one egg", async function () {

        const { phoenix, teammates } = await deployPhoenix();

        for (const teammate of teammates) {

            const address = await teammate.getAddress();

            await phoenix.connect(teammate).mint(address);
        }

        expect(await phoenix.totalSupply()).to.equal(6n);
    });

    it("Should prevent a teammate from minting twice", async function () {

        const { phoenix, teammates } = await deployPhoenix();

        const teammate = teammates[0];

        const address = await teammate.getAddress();

        await phoenix.connect(teammate).mint(address);

        await expect(
            phoenix.connect(teammate).mint(address)
        ).to.be.revertedWith("Already minted");
    });

    it("Should reject unauthorised wallets", async function () {

        const { phoenix, signers } = await deployPhoenix();

        const outsider = signers[6];

        const address = await outsider.getAddress();

        await expect(
            phoenix.connect(outsider).mint(address)
        ).to.be.revertedWith("Not authorised");
    });

    it("Should not allow more than six eggs", async function () {

        const { phoenix, teammates } = await deployPhoenix();

        for (const teammate of teammates) {

            const address = await teammate.getAddress();

            await phoenix.connect(teammate).mint(address);
        }

        expect(await phoenix.totalSupply()).to.equal(6n);

        const outsider = teammates[0];

        await expect(
            phoenix.connect(outsider).mint(
                await outsider.getAddress()
            )
        ).to.be.revertedWith("Already minted");
    });

    it("Should emit EggMinted event after minting", async function () {

        const { phoenix, teammates } = await deployPhoenix();

        const teammate = teammates[0];

        const address = await teammate.getAddress();

        await expect(
            phoenix.connect(teammate).mint(address)
        )
        .to.emit(phoenix, "EggMinted")
        .withArgs(address, address);
    });

});
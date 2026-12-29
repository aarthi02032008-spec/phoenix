import { useEffect, useRef, useState } from "react";
import { Contract, BrowserProvider, isAddress } from "ethers";
import { PHOENIX_EGG_ABI, PHOENIX_EGG_ADDRESS } from "./contract";
import { formatAddress, getMetaMaskProvider } from "./metamask";
import { PhoenixArtwork } from "./PhoenixArtwork";

type Feedback = {
  type: "info" | "success" | "error";
  text: string;
} | null;

function getErrorMessage(err: unknown): string {
  if (typeof err === "object" && err !== null) {
    const e = err as {
      code?: number | string;
      reason?: string;
      shortMessage?: string;
      message?: string;
    };
    if (e.code === 4001 || e.code === "ACTION_REJECTED") {
      return "Transaction or connection rejected in MetaMask.";
    }
    if (e.reason) return e.reason;
    if (e.shortMessage) return e.shortMessage;
    if (e.message) return e.message;
  }
  return "Something went wrong.";
}

export default function App() {
  const [account, setAccount] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnectMenuOpen, setIsConnectMenuOpen] = useState(false);
  const [isMinting, setIsMinting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const connectRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const provider = getMetaMaskProvider();
    if (!provider) return;

    const handleAccountsChanged = (accounts: unknown) => {
      if (!Array.isArray(accounts) || typeof accounts[0] !== "string") {
        setAccount(null);
      } else {
        setAccount((prev) =>
          prev && prev.toLowerCase() === accounts[0].toLowerCase()
            ? accounts[0]
            : null,
        );
      }
    };

    provider.on?.("accountsChanged", handleAccountsChanged);
    return () => {
      provider.removeListener?.("accountsChanged", handleAccountsChanged);
    };
  }, []);

  useEffect(() => {
    if (!isConnectMenuOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        connectRef.current &&
        !connectRef.current.contains(event.target as Node)
      ) {
        setIsConnectMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isConnectMenuOpen]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 5000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  async function connectMetaMask(): Promise<string | null> {
    const provider = getMetaMaskProvider();
    if (!provider) {
      setFeedback({
        type: "error",
        text: "MetaMask wallet not found. Please install MetaMask.",
      });
      return null;
    }

    setIsConnectMenuOpen(false);
    setIsConnecting(true);
    setFeedback({ type: "info", text: "Confirm connection in MetaMask..." });
    try {
      const accounts = (await provider.request({
        method: "eth_requestAccounts",
      })) as string[];
      const selectedAddress = accounts?.[0] ?? null;
      if (!selectedAddress) {
        setFeedback({ type: "error", text: "No MetaMask account selected." });
        return null;
      }

      const browserProvider = new BrowserProvider(provider);
      const signer = await browserProvider.getSigner();
      const confirmedAddress = await signer.getAddress();
      const confirmMessage = [
        "Confirm connection to Phoenix Egg",
        "",
        `Wallet: ${confirmedAddress}`,
        `Issued At: ${new Date().toISOString()}`,
      ].join("\n");

      await signer.signMessage(confirmMessage);

      setAccount(confirmedAddress);
      setFeedback({ type: "success", text: "MetaMask connected & confirmed." });
      return confirmedAddress;
    } catch (err) {
      setAccount(null);
      setFeedback({ type: "error", text: getErrorMessage(err) });
      return null;
    } finally {
      setIsConnecting(false);
    }
  }

  function handleConnectClick() {
    setIsConnectMenuOpen((open) => !open);
  }

  function handleDisconnectClick() {
    setAccount(null);
    setIsConnectMenuOpen(false);
    setFeedback(null);
  }

  async function handleMintClick() {
    if (isMinting) return;

    const activeAccount = account ?? (await connectMetaMask());
    if (!activeAccount) return;

    if (!isAddress(PHOENIX_EGG_ADDRESS)) {
      setFeedback({
        type: "error",
        text: "Contract address not set. Add VITE_CONTRACT_ADDRESS in frontend/.env.",
      });
      return;
    }

    const mmProvider = getMetaMaskProvider();
    if (!mmProvider) {
      setFeedback({
        type: "error",
        text: "MetaMask wallet not found. Please install MetaMask.",
      });
      return;
    }

    setIsMinting(true);
    setFeedback({ type: "info", text: "Confirm mint in MetaMask..." });

    try {
      const browserProvider = new BrowserProvider(mmProvider);
      const code = await browserProvider.getCode(PHOENIX_EGG_ADDRESS);
      if (code === "0x") {
        setFeedback({
          type: "error",
          text: "PhoenixEgg contract not found on the selected network.",
        });
        return;
      }

      const signer = await browserProvider.getSigner();
      const contract = new Contract(
        PHOENIX_EGG_ADDRESS,
        PHOENIX_EGG_ABI,
        signer,
      );

      const tx = await contract.mint(activeAccount);
      setFeedback({ type: "info", text: "Minting Phoenix Egg..." });
      await tx.wait();
      setFeedback({ type: "success", text: "Phoenix Egg minted!" });
    } catch (err) {
      setFeedback({ type: "error", text: getErrorMessage(err) });
    } finally {
      setIsMinting(false);
    }
  }

  return (
    <main className="page">
      <div className="connect-container" ref={connectRef}>
        <button
          type="button"
          className={`connect-button ${account ? "is-connected" : ""}`}
          onClick={handleConnectClick}
          disabled={isConnecting}
          aria-expanded={isConnectMenuOpen}
          aria-haspopup="menu"
        >
          {isConnecting ? (
            "Connecting..."
          ) : account ? (
            <>
              <span className="status-dot" aria-hidden="true" />
              {formatAddress(account)}
            </>
          ) : (
            "Connect"
          )}
        </button>

        {isConnectMenuOpen && !isConnecting && (
          <div className="connect-menu" role="menu">
            {account ? (
              <button
                type="button"
                className="wallet-option is-disconnect"
                role="menuitem"
                onClick={handleDisconnectClick}
              >
                Disconnect
              </button>
            ) : (
              <button
                type="button"
                className="wallet-option"
                role="menuitem"
                onClick={() => void connectMetaMask()}
              >
                <svg
                  className="metamask-icon"
                  viewBox="0 0 32 32"
                  aria-hidden="true"
                >
                  <polygon
                    fill="#E17726"
                    points="28.3,3.5 17.6,11.4 19.6,6.8"
                  />
                  <polygon
                    fill="#E27625"
                    points="3.7,3.5 14.3,11.5 12.4,6.8"
                  />
                  <polygon
                    fill="#E27625"
                    points="24.5,21.8 21.6,26.2 27.8,27.9 29.6,21.9"
                  />
                  <polygon
                    fill="#E27625"
                    points="2.4,21.9 4.2,27.9 10.4,26.2 7.5,21.8"
                  />
                  <polygon
                    fill="#E27625"
                    points="10,14.2 8.3,16.8 14.4,17.1 14.2,10.5"
                  />
                  <polygon
                    fill="#E27625"
                    points="22,14.2 17.7,10.4 17.6,17.1 23.7,16.8"
                  />
                  <polygon
                    fill="#E27625"
                    points="10.4,26.2 14.1,24.4 10.9,21.9"
                  />
                  <polygon
                    fill="#E27625"
                    points="17.9,24.4 21.6,26.2 21.1,21.9"
                  />
                  <polygon
                    fill="#D5BFB2"
                    points="21.6,26.2 17.9,24.4 18.2,26.8 18.2,27.9"
                  />
                  <polygon
                    fill="#D5BFB2"
                    points="10.4,26.2 13.8,27.9 13.8,26.8 14.1,24.4"
                  />
                  <polygon
                    fill="#233447"
                    points="13.9,20.2 10.8,19.3 13,18.3"
                  />
                  <polygon
                    fill="#233447"
                    points="18.1,20.2 19,18.3 21.2,19.3"
                  />
                  <polygon
                    fill="#CC6228"
                    points="10.4,26.2 10.9,21.8 7.5,21.9"
                  />
                  <polygon
                    fill="#CC6228"
                    points="21.1,21.8 21.6,26.2 24.5,21.9"
                  />
                  <polygon
                    fill="#CC6228"
                    points="23.7,16.8 17.6,17.1 18.1,20.2 19,18.3 21.2,19.3"
                  />
                  <polygon
                    fill="#CC6228"
                    points="10.8,19.3 13,18.3 13.9,20.2 14.4,17.1 8.3,16.8"
                  />
                  <polygon
                    fill="#F5841F"
                    points="22,14.2 23.7,16.8 21.2,19.3 21.1,21.8 24.5,21.9 28.3,14.2"
                  />
                  <polygon
                    fill="#F5841F"
                    points="10,14.2 3.7,14.2 7.5,21.9 10.9,21.8 10.8,19.3 8.3,16.8"
                  />
                </svg>
                <span>MetaMask</span>
              </button>
            )}
          </div>
        )}
      </div>

      <div className="egg-stage">
        <div className="egg-wrapper">
          <PhoenixArtwork />

          <button
            type="button"
            className="mint-button"
            onClick={handleMintClick}
            disabled={isMinting}
          >
            {isMinting ? "Minting..." : "Mint"}
          </button>
        </div>

        {feedback && (
          <p className={`feedback-pill is-${feedback.type}`} role="status">
            {feedback.text}
          </p>
        )}
      </div>
    </main>
  );
}

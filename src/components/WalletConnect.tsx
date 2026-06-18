import { useCurrentAccount, useDisconnectWallet, ConnectModal } from "@mysten/dapp-kit"
import { Button } from "./ui/button"

export function WalletConnect() {
  const account = useCurrentAccount()
  const { mutate: disconnect } = useDisconnectWallet()

  if (account) {
    return (
      <div className="flex items-center gap-2">
        <span className="hidden text-xs text-[var(--sea-ink-soft)] sm:block">
          {account.address.slice(0, 6)}...{account.address.slice(-4)}
        </span>
        <Button variant="outline" size="sm" onClick={() => disconnect()}>
          断开钱包
        </Button>
      </div>
    )
  }

  return (
    <ConnectModal trigger={<Button size="sm">连接钱包</Button>} />
  )
}

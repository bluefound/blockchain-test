import React, { useEffect, useRef } from 'react';
import { polygon, linea, bsc } from 'wagmi/chains';
import { Platform } from '@/constants';
import { useRouter } from 'next/router';
import Button from '@/components/button';
import Popover from '@/components/popover';
import { watchAccount } from '@wagmi/core';
import WalletPopover from './WalletPopover';
import Web3StatusInner from './Web3StatusInner';
import { useMutationLogin } from '@/hooks/user';
import { useIsMounted } from '@/hooks/useIsMounted';
import { useRecoilState, useRecoilValue, useSetRecoilState } from 'recoil';
import { getAccessToken } from '@/utils/authorization';
import { posterCaptureAtom } from '@/store/poster/state';
import { isConnectPopoverOpen } from '@/store/web3/state';
import PosterButton from '@/components/poster/PosterButton';
import { useAccount, useNetwork, useSwitchNetwork } from 'wagmi';
import { useSignInWithEthereum } from '@/hooks/useSignInWithEthereum';
import { accessTokenAtom } from '@/store/user/state';

function Web3Status() {
  const router = useRouter();
  const { chain } = useNetwork();
  const isMounted = useIsMounted();
  const { mutate } = useMutationLogin();
  const { address, isConnecting } = useAccount();
  const setAccessToken = useSetRecoilState(accessTokenAtom);
  const unwatchAccount = useRef<() => void>();
  const { signInWithEthereum } = useSignInWithEthereum({
    onSuccess: (args) => mutate({ ...args, platform: Platform.USER }),
  });
  const { isConnected } = useAccount({
    onConnect({ address, isReconnected }) {
      unwatchAccount.current = watchAccount(({ isConnected, address }) => {
        const accessToken = getAccessToken({ address });
        if (address && isConnected && !accessToken) {
          signInWithEthereum(address).then();
        }
      });
      if (isReconnected || !address) return;
      signInWithEthereum(address).then();
    },
    onDisconnect() {
      unwatchAccount.current?.();
    },
  });
  const { switchNetwork } = useSwitchNetwork();

  const [isOpen, setIsOpen] = useRecoilState(isConnectPopoverOpen);
  const posterCapture = useRecoilValue(posterCaptureAtom);

  // Supported networks for this dApp
  const supportedNetworks = [polygon, linea, bsc];
  const isNetworkSupported = supportedNetworks.some((n) => n.id === chain?.id);

  useEffect(() => {
    const accessToken = getAccessToken({ address });
    setAccessToken(accessToken);
  }, [address, setAccessToken]);

  if (!isMounted) return null;

  if (router.pathname === '/gamer/[address]') {
    return posterCapture ? <PosterButton /> : null;
  }

  if (isConnected) {
    if (!isNetworkSupported) {
      return (
        <div className="flex items-center gap-2">
          <span className="text-xs opacity-80">Network: {chain?.name ?? 'Unknown'}</span>
          <Button
            size="small"
            type="error"
            className="h-10"
            onClick={() => switchNetwork?.(polygon.id)}
          >
            Switch to Polygon
          </Button>
        </div>
      );
    }
    return (
      <div className="flex items-center">
        {router.pathname === '/gamer' && posterCapture && <PosterButton />}
        <div className="flex items-center gap-2 rounded-full bg-[#44465F]/60 text-sm">
          <span className="ml-3 hidden text-xs opacity-80 md:inline">Network: {chain?.name}</span>
          <Web3StatusInner />
        </div>
      </div>
    );
  } else {
    return (
      <div>
        <Popover open={isOpen} onOpenChange={(op) => setIsOpen(op)} render={({ close }) => <WalletPopover close={close} />}>
          <Button size="small" type="gradient" className="h-10 w-[120px]" disabled={isConnecting}>
            {isConnecting ? 'Connecting...' : 'Connect'}
          </Button>
        </Popover>
      </div>
    );
  }
}

export default Web3Status;

import { TokenApproval } from "@/components/TokenApproval";

export const metadata = {
  title: 'ERC20 Token Batch Approval',
  description: 'Approve multiple ERC20 tokens in a single transaction',
  other: {
    'fc:frame': JSON.stringify({
      version: "next",
      imageUrl: "https://via.placeholder.com/1200x630/007cba/ffffff?text=ERC20+Batch+Approval",
      button: {
        title: "Approve Tokens",
        action: {
          type: "launch_frame",
          name: "erc20-batch-approval",
          url: 'https://806d0b7454ab.ngrok-free.app',
          splashImageUrl: "https://via.placeholder.com/1200x630/007cba/ffffff?text=Loading...",
          splashBackgroundColor: "#007cba"
        }
      }
    })
  }
};

export default function Home() {
  return <TokenApproval />;
}

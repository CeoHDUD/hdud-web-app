import React from "react";
import AuthorNetworkDialog from "./AuthorNetworkDialog";

type Props = { open: boolean; authorId: number; authorName: string; onClose: () => void };
export default function FollowersDialog(props: Props) {
  return <AuthorNetworkDialog {...props} mode="followers" />;
}

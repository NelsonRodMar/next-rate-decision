import { shareImage, shareImageSize } from "@/components/share-image";
import { BANKS } from "@/lib/banks";

export const alt = `Next ${BANKS.ecb.shortName} Rate Decision`;
export const size = shareImageSize;
export const contentType = "image/png";

export default function Image() {
  return shareImage("ecb");
}

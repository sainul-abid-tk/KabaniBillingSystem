import "./globals.css";
import Providers from "./providers";

export const metadata = {
  title: "Ledgerly · Mini Billing",
  description: "A simple, modern billing workspace.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

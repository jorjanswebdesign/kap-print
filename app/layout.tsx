import "./globals.css";
export const metadata = { title: "Kapten Print" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><main className="mx-auto max-w-md space-y-4 p-4">{children}</main></body></html>;
}

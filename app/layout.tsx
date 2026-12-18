import "./style.css";
export const metadata = {
  title: "Relay · Support inbox",
  description: "Review support emails against a service ticket export.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

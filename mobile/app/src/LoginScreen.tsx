import { Auth } from "@supabase/auth-ui-react";
import { ThemeSupa } from "@supabase/auth-ui-shared";
import { useAuthStore } from "@asset-simulator/shared";

export default function LoginScreen() {
  const client = useAuthStore((s) => s.client);

  return (
    <main
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        background: "var(--mui-palette-background-default)",
        color: "var(--mui-palette-text-primary)",
        padding: "1rem",
      }}
    >
      <h1 style={{ fontSize: 24, fontWeight: 500, marginBottom: 8, color: "var(--mui-palette-text-primary)" }}>
        会計＆資産シミュレーター
      </h1>
      <p style={{ color: "var(--mui-palette-text-secondary)", marginBottom: 32, fontSize: 14 }}>ログインしてください</p>
      <div style={{ width: "100%", maxWidth: 400 }}>
        <Auth
          supabaseClient={client}
          appearance={{
            theme: ThemeSupa,
            variables: {
              default: {
                colors: { brand: "#1976d2", brandAccent: "#1565c0" },
              },
            },
          }}
          providers={["google", "github"]}
        />
      </div>
    </main>
  );
}

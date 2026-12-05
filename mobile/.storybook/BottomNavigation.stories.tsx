import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { BottomNavigation, MaterialIcon, materialIconPaths, type BottomNavigationItem } from "../components/BottomNavigation";

type TabId = "transaction" | "pl-bs" | "recurring" | "accounts";

const items: BottomNavigationItem<TabId>[] = [
  { value: "transaction", label: "取引", icon: <MaterialIcon path={materialIconPaths.calendarMonth} /> },
  { value: "pl-bs", label: "PL/BS", icon: <MaterialIcon path={materialIconPaths.assessment} /> },
  { value: "recurring", label: "定期取引", icon: <MaterialIcon path={materialIconPaths.autorenew} /> },
  { value: "accounts", label: "勘定科目", icon: <MaterialIcon path={materialIconPaths.listAlt} /> },
];

function Playground() {
  const [value, setValue] = useState<TabId>("transaction");
  return (
    <div style={{ width: 390, background: "var(--mui-palette-background-default)", paddingTop: 80 }}>
      <BottomNavigation items={items} value={value} onChange={setValue} ariaLabel="画面切り替え" />
    </div>
  );
}

const meta = {
  title: "Components/BottomNavigation",
  component: Playground,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
} satisfies Meta<typeof Playground>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

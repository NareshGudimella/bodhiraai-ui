import type { Metadata } from "next";
import { Suspense } from "react";
import { RoleUsersClient } from "./role-users-client";

export const metadata: Metadata = { title: "Users" };

/** 2026-11-30: loaded in the browser from the API (role-users-client.tsx), not by the web server; the tab title is set there. */
export default function SuperRoleUsersPage() {
  return (
    <Suspense>
      <RoleUsersClient />
    </Suspense>
  );
}

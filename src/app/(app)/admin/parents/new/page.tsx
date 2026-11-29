import type { Metadata } from "next";
import { NewPerson } from "../../people/new-person";

export const metadata: Metadata = { title: "Add to Parents" };

export default async function Page({ searchParams }: PageProps<"/admin/parents/new">) {
  const { role } = await searchParams;
  return <NewPerson section="parents" role={typeof role === "string" ? role : undefined} />;
}

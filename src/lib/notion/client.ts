import { Client } from "@notionhq/client";
import { NOTION_TOKEN } from "../config";

export function getNotionClient(): Client | null {
  if (!NOTION_TOKEN) return null;
  return new Client({ auth: NOTION_TOKEN });
}

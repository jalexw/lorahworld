"use client";

import type { ReactElement } from "react";

import { Tabs, TabsList, TabsTrigger } from "@schemavaults/ui";
import { Palette, Shirt, Eye } from "lucide-react";
import { cn } from "@schemavaults/ui";
import ExtrasTab from "./editor-tabs/extras";
import ClothingTab from "./editor-tabs/clothing";
import AppearanceTab from "./editor-tabs/appearance";

function CharacterEditorControlTabs(): ReactElement {
  return (
    <div className="space-y-4">
      <Tabs defaultValue="appearance" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger
            value="appearance"
            className={cn("flex items-center gap-1 p-2", "hover:bg-gray-200")}
          >
            <Palette className="w-4 h-4" />
            <span className="hidden sm:inline">Face</span>
          </TabsTrigger>
          <TabsTrigger
            value="clothing"
            className={cn("flex items-center gap-1 p-2", "hover:bg-gray-200")}
          >
            <Shirt className="w-4 h-4" />
            <span className="hidden sm:inline">Outfit</span>
          </TabsTrigger>
          <TabsTrigger
            value="extra"
            className={cn("flex items-center gap-1 p-2", "hover:bg-gray-200")}
          >
            <Eye className="w-4 h-4" />
            <span className="hidden sm:inline">Extra</span>
          </TabsTrigger>
        </TabsList>

        <AppearanceTab />

        <ClothingTab />

        <ExtrasTab />
      </Tabs>
    </div>
  );
}

export default CharacterEditorControlTabs;

"use client";

import type { ReactElement } from "react";

import { Tabs, TabsList, TabsTrigger } from "@schemavaults/ui";
import { Palette, PersonStanding, Shirt, Eye, Smile } from "lucide-react";
import { cn } from "@schemavaults/ui";
import ExtrasTab from "./editor-tabs/extras";
import ClothingTab from "./editor-tabs/clothing";
import AppearanceTab from "./editor-tabs/appearance";
import BodyTab from "./editor-tabs/body";
import FeaturesTab from "./editor-tabs/features";

function CharacterEditorControlTabs(): ReactElement {
  return (
    <div className="space-y-4">
      <Tabs defaultValue="appearance" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger
            value="appearance"
            className={cn("flex items-center gap-1 p-2", "hover:bg-accent hover:text-accent-foreground")}
          >
            <Palette className="w-4 h-4" />
            <span className="hidden sm:inline">Face</span>
          </TabsTrigger>
          <TabsTrigger
            value="features"
            className={cn("flex items-center gap-1 p-2", "hover:bg-accent hover:text-accent-foreground")}
          >
            <Smile className="w-4 h-4" />
            <span className="hidden sm:inline">Features</span>
          </TabsTrigger>
          <TabsTrigger
            value="body"
            className={cn("flex items-center gap-1 p-2", "hover:bg-accent hover:text-accent-foreground")}
          >
            <PersonStanding className="w-4 h-4" />
            <span className="hidden sm:inline">Body</span>
          </TabsTrigger>
          <TabsTrigger
            value="clothing"
            className={cn("flex items-center gap-1 p-2", "hover:bg-accent hover:text-accent-foreground")}
          >
            <Shirt className="w-4 h-4" />
            <span className="hidden sm:inline">Outfit</span>
          </TabsTrigger>
          <TabsTrigger
            value="extra"
            className={cn("flex items-center gap-1 p-2", "hover:bg-accent hover:text-accent-foreground")}
          >
            <Eye className="w-4 h-4" />
            <span className="hidden sm:inline">Extra</span>
          </TabsTrigger>
        </TabsList>

        <AppearanceTab />

        <FeaturesTab />

        <BodyTab />

        <ClothingTab />

        <ExtrasTab />
      </Tabs>
    </div>
  );
}

export default CharacterEditorControlTabs;

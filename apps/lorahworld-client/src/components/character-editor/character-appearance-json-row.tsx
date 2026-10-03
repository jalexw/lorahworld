"use client";

import {
  type ChangeEvent,
  type ReactElement,
  useCallback,
  useMemo,
  useRef,
} from "react";
import {
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  JsonViewer,
  type JsonValue,
} from "@schemavaults/ui";
import { Braces, Download, Upload } from "lucide-react";
import useCharacterEditorConfig from "@/components/character-editor/hooks/useCharacterEditorConfig";
import useExportCharacterAppearanceJson, {
  CHARACTER_APPEARANCE_EXPORT_FILENAME,
} from "@/components/character-editor/hooks/useExportCharacterAppearanceJson";
import useImportCharacterAppearanceJson from "@/components/character-editor/hooks/useImportCharacterAppearanceJson";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";

function ExportCharacterAppearanceButton(): ReactElement {
  const exportCharacterAppearance = useExportCharacterAppearanceJson();

  return (
    <Button size="sm" onClick={exportCharacterAppearance}>
      <Download className="w-4 h-4 mr-2" />
      Export JSON
    </Button>
  );
}

function ImportCharacterAppearanceButton(): ReactElement {
  const importCharacterAppearance = useImportCharacterAppearanceJson();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const onFileSelected = useCallback(
    (e: ChangeEvent<HTMLInputElement>): void => {
      const file: File | undefined = e.target.files?.[0];
      // Clear the input so re-uploading the same file still fires a change.
      e.target.value = "";
      if (!file) {
        return;
      }
      void importCharacterAppearance(file);
    },
    [importCharacterAppearance],
  );

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
        onChange={onFileSelected}
      />
      <Button
        variant="outline"
        size="sm"
        onClick={(e): void => {
          e.preventDefault();
          fileInputRef.current?.click();
        }}
      >
        <Upload className="w-4 h-4 mr-2" />
        Import JSON
      </Button>
    </>
  );
}

/**
 * The open section's body: the JSON (built only while the section is open, so
 * a closed section costs nothing as the appearance is tweaked) and the
 * import/export controls that read and replace it.
 */
function CharacterAppearanceJsonPanel(): ReactElement {
  const config: PlayerAppearanceDefinition = useCharacterEditorConfig();

  // Round-tripping through JSON drops the `undefined` values an appearance
  // definition may carry, leaving exactly what the export would write to disk.
  const json = useMemo<JsonValue>(
    () => JSON.parse(JSON.stringify(config)) as JsonValue,
    [config],
  );

  return (
    // px-1 lines the panel up with the trigger's wider (card-like) padding.
    <div className="space-y-4 px-1">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Export it to a file, or import a previously exported file to replace
          the appearance you are editing.
        </p>
        <div className="flex gap-2">
          <ImportCharacterAppearanceButton />
          <ExportCharacterAppearanceButton />
        </div>
      </div>
      <JsonViewer
        value={json}
        title={CHARACTER_APPEARANCE_EXPORT_FILENAME}
        defaultExpandLevel={Infinity}
        maxHeight="16rem"
      />
    </div>
  );
}

/**
 * Collapsed-by-default section at the bottom of the editor showing the
 * appearance the editor currently has open as JSON, with import/export.
 */
export default function CharacterAppearanceJsonRow(): ReactElement {
  return (
    <Collapsible
      defaultOpen={false}
      variant="outline"
      size="lg"
      className="bg-card text-card-foreground shadow-sm"
    >
      <CollapsibleTrigger className="px-6">
        <span className="flex items-center gap-2 text-lg font-semibold leading-none tracking-tight">
          <Braces className="w-5 h-5" aria-hidden="true" />
          Character Data
        </span>
        <span className="mt-2 block text-xs font-normal text-muted-foreground">
          This JSON data represents your character configuration.
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <CharacterAppearanceJsonPanel />
      </CollapsibleContent>
    </Collapsible>
  );
}

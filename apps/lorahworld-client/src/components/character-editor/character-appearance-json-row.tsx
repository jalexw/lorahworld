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
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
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
 * Full-width row (below the preview and the customization tabs) showing the
 * appearance the editor currently has open, plus the JSON import/export
 * controls that read and replace it.
 */
export default function CharacterAppearanceJsonRow(): ReactElement {
  const config: PlayerAppearanceDefinition = useCharacterEditorConfig();

  // Round-tripping through JSON drops the `undefined` values an appearance
  // definition may carry, leaving exactly what the export would write to disk.
  const json = useMemo<JsonValue>(
    () => JSON.parse(JSON.stringify(config)) as JsonValue,
    [config],
  );

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Braces className="w-5 h-5" />
              Character Data
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-2">
              This JSON data represents your character configuration. Export it
              to a file, or import a previously exported file to replace the
              appearance you are editing.
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <ImportCharacterAppearanceButton />
            <ExportCharacterAppearanceButton />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <JsonViewer
          value={json}
          title={CHARACTER_APPEARANCE_EXPORT_FILENAME}
          defaultExpandLevel={Infinity}
          maxHeight="16rem"
        />
      </CardContent>
    </Card>
  );
}

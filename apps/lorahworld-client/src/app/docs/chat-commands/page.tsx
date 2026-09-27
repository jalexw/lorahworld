import "server-only";
import type { ReactElement } from "react";
import type { Metadata } from "next";
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@schemavaults/ui";
import type { IChatCommandHelpEntry } from "@/game/chat/chat-commands";
import ArgumentChoices from "@/components/game-server-chat/ArgumentChoices";
import {
  buildChatCommandWikiStats,
  chatCommandWikiAnchorId,
  DocsArticleHeader,
  groupChatCommandsByAudience,
  listChatCommandWikiEntries,
  WikiStatList,
  type WikiStat,
} from "@/components/docs";

const CHAT_COMMANDS_DESCRIPTION =
  "Every command you can type into the chat: what it does, how to call it, and who is allowed to.";

function ChatCommandWikiEntry({
  command,
}: {
  command: IChatCommandHelpEntry;
}): ReactElement {
  const stats: WikiStat[] = buildChatCommandWikiStats(command);
  return (
    <Card id={chatCommandWikiAnchorId(command.name)} className="scroll-mt-4">
      <CardHeader className="flex flex-col gap-1.5 space-y-0">
        <div className="flex flex-row flex-wrap items-center gap-2">
          <CardTitle className="font-mono text-xl">{`/${command.name}`}</CardTitle>
          {command.adminOnly && <Badge variant="destructive">Admin</Badge>}
        </div>
        <CardDescription>{command.description}</CardDescription>
        <code className="w-fit max-w-full rounded bg-muted px-2 py-1 text-sm break-words">
          {`/${command.name}`}
          {command.arguments && (
            <>
              {" "}
              <ArgumentChoices text={command.arguments} />
            </>
          )}
        </code>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <WikiStatList stats={stats} />
      </CardContent>
    </Card>
  );
}

function ChatCommandSection({
  title,
  description,
  commands,
}: {
  title: string;
  description: string;
  commands: readonly IChatCommandHelpEntry[];
}): ReactElement {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {commands.map((command: IChatCommandHelpEntry) => (
        <ChatCommandWikiEntry key={command.name} command={command} />
      ))}
    </section>
  );
}

export default function DocsChatCommandsPage(): ReactElement {
  const { everyone, admins } = groupChatCommandsByAudience(
    listChatCommandWikiEntries(),
  );

  return (
    <article className="flex flex-col gap-6">
      <DocsArticleHeader
        title="Chat Commands"
        description={CHAT_COMMANDS_DESCRIPTION}
      >
        <p className="text-sm text-muted-foreground">
          A chat line that starts with a slash runs a command instead of being
          said out loud — press <kbd>/</kbd> in game to open the chat with the
          slash already typed, or use the chat panel in the lobby, where
          commands work before you have joined a world. Arguments in
          &lt;angle brackets&gt; are required and ones in [square brackets]
          are optional; a list like &lt;clear|cloudy|rain&gt; means pick one.
          Type <code>/help</code> in the chat for this same list.
        </p>
      </DocsArticleHeader>

      <ChatCommandSection
        title="For everyone"
        description="Any player can run these."
        commands={everyone}
      />
      <ChatCommandSection
        title="For admins"
        description="The server only runs these for the admins listed on it; anyone else gets its refusal in the chat. /help marks them with the same Admin badge."
        commands={admins}
      />
    </article>
  );
}

export const metadata: Metadata = {
  title: "Chat Commands",
  description: CHAT_COMMANDS_DESCRIPTION,
};

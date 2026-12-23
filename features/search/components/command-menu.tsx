"use client";

import { keepPreviousData, skipToken, useQuery } from "@tanstack/react-query";
import { AtSignIcon, HashIcon, MoonIcon, PlusIcon, SunIcon, UserIcon, XIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useParams, useRouter } from "next/navigation";
import { type KeyboardEvent, type ReactNode, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Command, CommandDialog, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { UserAvatar } from "@/components/user-avatar";
import { CreateChannelDialog } from "@/features/channel/components/create-new-channel";
import { MessagePreview } from "@/features/message/components/message-preview";
import { messagePath } from "@/features/message/lib/message-link";
import { ChannelUnreadBadge } from "@/features/unread/components/channel-unread-badge";
import { useChannelUnread } from "@/features/unread/hooks/use-unread";
import { useCurrentWorkspace } from "@/features/workspace/hooks/use-current-workspace";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { orpc } from "@/lib/orpc";
import { matchesSearch, toSearchWords } from "@/lib/search-words";

const SEARCH_DELAY_MS = 200;
/** Keeps channels and people from pushing messages out of view. */
const MAX_PEOPLE = 5;

type Filter = { id: string; name: string };
type FilterName = "channel" | "author";

type CommandMenuProps = { open: boolean; onOpenChange: (open: boolean) => void };

export function CommandMenu({ open, onOpenChange }: CommandMenuProps) {
  const router = useRouter();
  const [isCreatingChannel, setIsCreatingChannel] = useState(false);
  // The page that opens takes the focus, instead of whatever had it before.
  const keepsFocus = useRef(true);

  const close = ({ keepFocus = true } = {}) => {
    keepsFocus.current = keepFocus;
    onOpenChange(false);
  };

  return (
    <>
      <CommandDialog
        title="Search"
        description="Find messages, channels and people, or run a command."
        className="top-[12dvh] sm:max-w-xl"
        open={open}
        onOpenChange={(next) => {
          keepsFocus.current = true;
          onOpenChange(next);
        }}
        finalFocus={() => keepsFocus.current}
      >
        <CommandMenuContent
          onNavigate={(path) => {
            close({ keepFocus: false });
            router.push(path);
          }}
          onCreateChannel={() => {
            close({ keepFocus: false });
            setIsCreatingChannel(true);
          }}
          onDone={close}
        />
      </CommandDialog>

      <CreateChannelDialog open={isCreatingChannel} onOpenChange={setIsCreatingChannel} />
    </>
  );
}

type CommandMenuContentProps = {
  onNavigate: (path: string) => void;
  onCreateChannel: () => void;
  onDone: () => void;
};

/** Mounted each time the menu opens, so it always starts empty. */
function CommandMenuContent({ onNavigate, onCreateChannel, onDone }: CommandMenuContentProps) {
  const { workspaceId, channelId } = useParams<{ workspaceId: string; channelId?: string }>();
  const { isAdmin } = useCurrentWorkspace();
  const { resolvedTheme, setTheme } = useTheme();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [channel, setChannel] = useState<Filter | null>(null);
  const [author, setAuthor] = useState<Filter | null>(null);
  /** The filter being chosen. The list then shows only its options. */
  const [choosing, setChoosing] = useState<FilterName | null>(null);

  const { data: channels = [] } = useQuery(orpc.channel.list.queryOptions({ input: { workspaceId } }));
  const { data: members = [] } = useQuery(orpc.workspace.member.list.queryOptions({ input: { workspaceId } }));
  const { data: workspaces = [] } = useQuery(orpc.workspace.list.queryOptions());

  const hasWords = toSearchWords(query).length > 0;
  const hasFilter = channel !== null || author !== null;
  const matching = <T extends { name: string }>(items: T[]) => items.filter(({ name }) => matchesSearch(name, query));

  const choose = (filter: FilterName | null) => {
    setChoosing(filter);
    setQuery("");
    inputRef.current?.focus();
  };

  const applyFilter = (filter: FilterName, value: Filter | null) => {
    if (filter === "channel") setChannel(value);
    else setAuthor(value);

    setChoosing(null);
    // The words were only there to find the option.
    if (value) setQuery("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && choosing) {
      event.preventDefault();
      event.stopPropagation();
      choose(null);
    } else if (event.key === "Backspace" && query === "") {
      if (choosing) choose(null);
      else if (author) setAuthor(null);
      else if (channel) setChannel(null);
    }
  };

  const channelOptions = matching(channels);
  const memberOptions = matching(members);
  const actions = matching(
    [
      { name: "Go to mentions", icon: <AtSignIcon />, run: () => onNavigate(`/workspace/${workspaceId}/mentions`) },
      isAdmin && { name: "Create a channel", icon: <PlusIcon />, run: onCreateChannel },
      {
        name: resolvedTheme === "dark" ? "Switch to light theme" : "Switch to dark theme",
        icon: resolvedTheme === "dark" ? <SunIcon /> : <MoonIcon />,
        run: () => {
          setTheme(resolvedTheme === "dark" ? "light" : "dark");
          onDone();
        },
      },
      { name: "Account settings", icon: <UserIcon />, run: () => onNavigate("/account") },
    ].filter((action) => action !== false)
  );
  const currentChannel = channels.find(({ id }) => id === channelId);

  return (
    <Command label="Search" shouldFilter={false} loop onKeyDown={handleKeyDown}>
      <CommandInput
        ref={inputRef}
        value={query}
        onValueChange={setQuery}
        maxLength={200}
        className="pointer-coarse:text-base"
        placeholder={
          choosing === "channel"
            ? "Choose a channel…"
            : choosing === "author"
              ? "Choose a person…"
              : "Search messages, channels and people…"
        }
      />

      <div className="flex flex-wrap items-center gap-1.5 px-2 pt-2 pb-1">
        <FilterButton
          icon={<HashIcon />}
          label="In any channel"
          value={channel && `In #${channel.name}`}
          isChoosing={choosing === "channel"}
          onChoose={() => choose(choosing === "channel" ? null : "channel")}
          onClear={() => applyFilter("channel", null)}
        />
        <FilterButton
          icon={<UserIcon />}
          label="From anyone"
          value={author && `From ${author.name}`}
          isChoosing={choosing === "author"}
          onChoose={() => choose(choosing === "author" ? null : "author")}
          onClear={() => applyFilter("author", null)}
        />
      </div>

      <CommandList className="max-h-[min(28rem,60dvh)]">
        {choosing === "channel" && (
          <CommandGroup heading="Channels">
            {channelOptions.map(({ id, name }) => (
              <CommandItem key={id} value={`channel-${id}`} onSelect={() => applyFilter("channel", { id, name })}>
                <HashIcon />
                {name}
              </CommandItem>
            ))}
            {channelOptions.length === 0 && <Note>No channel has this name.</Note>}
          </CommandGroup>
        )}

        {choosing === "author" && (
          <CommandGroup heading="People">
            {memberOptions.map((member) => (
              <PersonItem key={member.id} person={member} onSelect={(person) => applyFilter("author", person)} />
            ))}
            {memberOptions.length === 0 && <Note>Nobody here has this name.</Note>}
          </CommandGroup>
        )}

        {!choosing && !hasFilter && (
          <>
            {!hasWords && currentChannel && (
              <CommandGroup heading="Search">
                <CommandItem value="search-here" onSelect={() => applyFilter("channel", currentChannel)}>
                  <HashIcon />
                  Search in #{currentChannel.name}
                </CommandItem>
              </CommandGroup>
            )}

            {channelOptions.length > 0 && (
              <CommandGroup heading="Channels">
                {channelOptions.map(({ id, name }) => (
                  <ChannelItem
                    key={id}
                    id={id}
                    name={name}
                    onSelect={() => onNavigate(`/workspace/${workspaceId}/channel/${id}`)}
                  />
                ))}
              </CommandGroup>
            )}

            {hasWords && memberOptions.length > 0 && (
              <CommandGroup heading="People">
                {memberOptions.slice(0, MAX_PEOPLE).map((member) => (
                  <PersonItem
                    key={member.id}
                    person={member}
                    hint="See messages"
                    onSelect={(person) => applyFilter("author", person)}
                  />
                ))}
              </CommandGroup>
            )}

            {actions.length > 0 && (
              <CommandGroup heading="Actions">
                {actions.map(({ name, icon, run }) => (
                  <CommandItem key={name} value={`action-${name}`} onSelect={run}>
                    {icon}
                    {name}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            <WorkspaceItems
              workspaces={matching(workspaces).filter(({ id }) => id !== workspaceId)}
              onSelect={(id) => onNavigate(`/workspace/${id}`)}
            />
          </>
        )}

        {!choosing && (hasWords || hasFilter) && (
          <MessageResults
            workspaceId={workspaceId}
            query={query}
            channelId={channel?.id}
            authorId={author?.id}
            onNavigate={onNavigate}
          />
        )}
      </CommandList>
    </Command>
  );
}

type FilterButtonProps = {
  icon: ReactNode;
  label: string;
  /** What is chosen, or null. */
  value: string | null;
  isChoosing: boolean;
  onChoose: () => void;
  onClear: () => void;
};

function FilterButton({ icon, label, value, isChoosing, onChoose, onClear }: FilterButtonProps) {
  return value ? (
    <Button type="button" size="xs" variant="secondary" className="max-w-56" onClick={onClear}>
      {icon}
      <span className="truncate">{value}</span>
      <XIcon aria-hidden />
      <span className="sr-only">, remove filter</span>
    </Button>
  ) : (
    <Button type="button" size="xs" variant="outline" aria-pressed={isChoosing} onClick={onChoose}>
      {icon}
      {label}
    </Button>
  );
}

function ChannelItem({ id, name, onSelect }: Filter & { onSelect: () => void }) {
  const { unreadCount = 0, mentionCount = 0 } = useChannelUnread(id) ?? {};

  return (
    <CommandItem value={`channel-${id}`} onSelect={onSelect}>
      <HashIcon />
      <span className="truncate">{name}</span>
      <ChannelUnreadBadge unreadCount={unreadCount} mentionCount={mentionCount} />
    </CommandItem>
  );
}

type Person = Filter & { image: string | null };

type PersonItemProps = { person: Person; hint?: string; onSelect: (person: Filter) => void };

function PersonItem({ person, hint, onSelect }: PersonItemProps) {
  return (
    <CommandItem value={`person-${person.id}`} onSelect={() => onSelect({ id: person.id, name: person.name })}>
      <UserAvatar user={person} className="size-6 text-xs" />
      <span className="truncate">{person.name}</span>
      {hint && <span className="ml-auto shrink-0 text-xs text-muted-foreground">{hint}</span>}
    </CommandItem>
  );
}

function WorkspaceItems({ workspaces, onSelect }: { workspaces: Filter[]; onSelect: (id: string) => void }) {
  if (workspaces.length === 0) return null;

  return (
    <CommandGroup heading="Workspaces">
      {workspaces.map(({ id, name }) => (
        <CommandItem key={id} value={`workspace-${id}`} onSelect={() => onSelect(id)}>
          Switch to {name}
        </CommandItem>
      ))}
    </CommandGroup>
  );
}

type MessageResultsProps = {
  workspaceId: string;
  query: string;
  channelId?: string;
  authorId?: string;
  onNavigate: (path: string) => void;
};

function MessageResults({ workspaceId, query, channelId, authorId, onNavigate }: MessageResultsProps) {
  const settledQuery = useDebouncedValue(query.trim(), SEARCH_DELAY_MS);
  const canSearch = toSearchWords(settledQuery).length > 0 || !!channelId || !!authorId;

  const { data, isError, isPlaceholderData, refetch } = useQuery(
    orpc.message.search.queryOptions({
      input: canSearch ? { workspaceId, query: settledQuery, channelId, authorId } : skipToken,
      placeholderData: keepPreviousData,
      // Messages change all the time.
      staleTime: 0,
    })
  );

  const isStale = isPlaceholderData || settledQuery !== query.trim();

  return (
    <CommandGroup heading="Messages" className={isStale ? "opacity-60" : undefined}>
      {data?.results.map(({ message, channelName }) => (
        <CommandItem
          key={message.id}
          value={`message-${message.id}`}
          onSelect={() => onNavigate(messagePath(workspaceId, message))}
        >
          <MessagePreview message={message} channelName={channelName} query={settledQuery} />
        </CommandItem>
      ))}

      {isError ? (
        <Note>
          We couldn&apos;t search the messages.
          <Button type="button" size="xs" variant="outline" onClick={() => refetch()}>
            Try again
          </Button>
        </Note>
      ) : !data ? (
        <Note>Searching…</Note>
      ) : data.results.length === 0 ? (
        <Note>{isStale ? "Searching…" : "No messages found."}</Note>
      ) : (
        data.hasMore && <Note>Showing the latest {data.results.length}. Add words or a filter to narrow it down.</Note>
      )}
    </CommandGroup>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-2 px-2 py-2 text-sm text-muted-foreground">
      {children}
    </p>
  );
}

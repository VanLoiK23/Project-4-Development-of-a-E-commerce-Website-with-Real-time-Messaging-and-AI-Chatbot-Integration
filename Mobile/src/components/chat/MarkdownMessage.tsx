import React from "react";
import {
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { ExternalLink } from "lucide-react-native";

interface MarkdownMessageProps {
  content: string;
}

type InlineToken =
  | { type: "text"; text: string }
  | { type: "bold"; text: string }
  | { type: "italic"; text: string }
  | { type: "boldItalic"; text: string }
  | { type: "strike"; text: string }
  | { type: "code"; text: string }
  | { type: "link"; label: string; href: string };

type MarkdownBlock =
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "paragraph"; text: string }
  | { type: "bulletList"; items: { indent: number; text: string }[] }
  | { type: "orderedList"; items: { number: string; text: string }[] }
  | { type: "blockquote"; lines: string[] }
  | { type: "codeBlock"; code: string }
  | { type: "hr" }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "linkButton"; label: string; href: string };

export function getSafeExternalUrl(href?: string): string | undefined {
  if (!href) return undefined;
  const trimmed = href.trim();

  if (trimmed.startsWith("/products/")) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}

export function extractProductSlugFromUrl(href: string): string | null {
  if (href.startsWith("/products/")) {
    const match = href.match(/^\/products\/([^/?#]+)\/?$/i);
    return match?.[1] ? decodeURIComponent(match[1]) : null;
  }

  try {
    const url = new URL(href);
    const match = url.pathname.match(/^\/products\/([^/?#]+)\/?$/i);
    if (!match?.[1]) return null;
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

function tokenizeInline(input: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const pattern =
    /(\[([^\]]+)\]\(((?:https?:\/\/|\/products\/)[^\s)]+)\)|`([^`]+)`|\*\*\*([^*]+)\*\*\*|\*\*([^*]+)\*\*|__([^_]+)__|~~([^~]+)~~|\*([^*\n]+)\*)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(input)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({
        type: "text",
        text: input.slice(lastIndex, match.index),
      });
    }

    if (match[2] !== undefined && match[3] !== undefined) {
      tokens.push({ type: "link", label: match[2], href: match[3] });
    } else if (match[4] !== undefined) {
      tokens.push({ type: "code", text: match[4] });
    } else if (match[5] !== undefined) {
      tokens.push({ type: "boldItalic", text: match[5] });
    } else if (match[6] !== undefined) {
      tokens.push({ type: "bold", text: match[6] });
    } else if (match[7] !== undefined) {
      tokens.push({ type: "bold", text: match[7] });
    } else if (match[8] !== undefined) {
      tokens.push({ type: "strike", text: match[8] });
    } else if (match[9] !== undefined) {
      tokens.push({ type: "italic", text: match[9] });
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < input.length) {
    tokens.push({ type: "text", text: input.slice(lastIndex) });
  }

  return tokens.length > 0 ? tokens : [{ type: "text", text: input }];
}

function isTableDividerLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes("|") && !trimmed.includes("-")) return false;
  const cells = splitTableRow(trimmed);
  return (
    cells.length > 0 &&
    cells.every((cell) => /^:?-{3,}:?$/.test(cell.trim()))
  );
}

function splitTableRow(line: string): string[] {
  let trimmed = line.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|")) trimmed = trimmed.slice(0, -1);
  return trimmed.split("|").map((cell) => cell.trim());
}

function isStandaloneLinkLine(line: string): { label: string; href: string } | null {
  const match = line
    .trim()
    .match(/^\[([^\]]+)\]\(((?:https?:\/\/|\/products\/)[^\s)]+)\)$/);
  if (!match) return null;
  return { label: match[1], href: match[2] };
}

function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const rawLine = lines[index];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith("```")) {
        codeLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push({ type: "codeBlock", code: codeLines.join("\n") });
      continue;
    }

    // Horizontal rule
    if (/^(?:---+|\*\*\*+|___+)$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      index += 1;
      continue;
    }

    // Heading (#, ##, ###)
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = Math.min(headingMatch[1].length, 3) as 1 | 2 | 3;
      blocks.push({ type: "heading", level, text: headingMatch[2].trim() });
      index += 1;
      continue;
    }

    // Standalone link button, e.g. [Xem chi tiết](http://localhost/products/...)
    const standaloneLink = isStandaloneLinkLine(trimmed);
    if (standaloneLink) {
      blocks.push({
        type: "linkButton",
        label: standaloneLink.label,
        href: standaloneLink.href,
      });
      index += 1;
      continue;
    }

    // GFM Table
    if (
      trimmed.includes("|") &&
      index + 1 < lines.length &&
      isTableDividerLine(lines[index + 1])
    ) {
      const headers = splitTableRow(trimmed);
      index += 2;
      const rows: string[][] = [];
      while (index < lines.length) {
        const rowLine = lines[index].trim();
        if (!rowLine || !rowLine.includes("|")) break;
        const cells = splitTableRow(rowLine);
        const normalized = headers.map((_, colIdx) => cells[colIdx] ?? "");
        rows.push(normalized);
        index += 1;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (index < lines.length && lines[index].trim().startsWith(">")) {
        quoteLines.push(lines[index].trim().replace(/^>\s?/, ""));
        index += 1;
      }
      blocks.push({ type: "blockquote", lines: quoteLines });
      continue;
    }

    // Unordered list
    if (/^\s*[-*+]\s+/.test(rawLine)) {
      const items: { indent: number; text: string }[] = [];
      while (index < lines.length) {
        const itemMatch = lines[index].match(/^(\s*)[-*+]\s+(.+)$/);
        if (!itemMatch) break;
        items.push({
          indent: Math.floor(itemMatch[1].length / 2),
          text: itemMatch[2].trim(),
        });
        index += 1;
      }
      blocks.push({ type: "bulletList", items });
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(rawLine)) {
      const items: { number: string; text: string }[] = [];
      while (index < lines.length) {
        const itemMatch = lines[index].match(/^\s*(\d+)\.\s+(.+)$/);
        if (!itemMatch) break;
        items.push({
          number: itemMatch[1],
          text: itemMatch[2].trim(),
        });
        index += 1;
      }
      blocks.push({ type: "orderedList", items });
      continue;
    }

    // Paragraph (stop at next structural block)
    const paragraphLines: string[] = [];
    while (index < lines.length) {
      const candidate = lines[index];
      const candidateTrimmed = candidate.trim();
      if (
        !candidateTrimmed ||
        candidateTrimmed.startsWith("```") ||
        /^(?:---+|\*\*\*+|___+)$/.test(candidateTrimmed) ||
        /^#{1,6}\s+/.test(candidateTrimmed) ||
        candidateTrimmed.startsWith(">") ||
        /^\s*[-*+]\s+/.test(candidate) ||
        /^\s*\d+\.\s+/.test(candidate) ||
        Boolean(isStandaloneLinkLine(candidateTrimmed)) ||
        (candidateTrimmed.includes("|") &&
          index + 1 < lines.length &&
          isTableDividerLine(lines[index + 1]))
      ) {
        break;
      }
      paragraphLines.push(candidateTrimmed);
      index += 1;
    }

    if (paragraphLines.length > 0) {
      blocks.push({ type: "paragraph", text: paragraphLines.join("\n") });
    } else {
      index += 1;
    }
  }

  return blocks;
}

export function MarkdownMessage({ content }: MarkdownMessageProps) {
  const router = useRouter();
  const blocks = parseMarkdownBlocks(content);

  const handleOpenLink = (href: string) => {
    const safeHref = getSafeExternalUrl(href);
    if (!safeHref) return;

    const productSlug = extractProductSlugFromUrl(safeHref);
    if (productSlug) {
      router.push({
        pathname: "/products/[slug]",
        params: { slug: productSlug },
      });
      return;
    }

    void Linking.openURL(safeHref);
  };

  const renderInline = (text: string, baseClassName = "text-[13px] leading-5 text-ink") => {
    const tokens = tokenizeInline(text);

    return (
      <Text className={baseClassName}>
        {tokens.map((token, idx) => {
          switch (token.type) {
            case "bold":
              return (
                <Text key={idx} className="font-bold text-ink">
                  {token.text}
                </Text>
              );
            case "italic":
              return (
                <Text key={idx} className="italic">
                  {token.text}
                </Text>
              );
            case "boldItalic":
              return (
                <Text key={idx} className="font-bold italic text-ink">
                  {token.text}
                </Text>
              );
            case "strike":
              return (
                <Text key={idx} className="line-through text-ink-3">
                  {token.text}
                </Text>
              );
            case "code":
              return (
                <Text
                  key={idx}
                  className="font-mono text-[12px] bg-canvas text-ink px-1"
                >
                  {token.text}
                </Text>
              );
            case "link": {
              const safeHref = getSafeExternalUrl(token.href);
              if (!safeHref) return <Text key={idx}>{token.label}</Text>;
              const trimmedLabel = token.label.trim();
              const displayLabel =
                trimmedLabel === safeHref || /^https?:\/\//i.test(trimmedLabel)
                  ? "Mở liên kết"
                  : trimmedLabel;
              return (
                <Text
                  key={idx}
                  onPress={() => handleOpenLink(safeHref)}
                  className="font-semibold text-ai-ink underline"
                >
                  {displayLabel}
                </Text>
              );
            }
            default:
              return <Text key={idx}>{token.text}</Text>;
          }
        })}
      </Text>
    );
  };

  return (
    <View className="gap-2">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "heading": {
            const headingStyle =
              block.level === 1
                ? "text-base font-bold text-ink leading-6"
                : block.level === 2
                  ? "text-sm font-bold text-ink leading-5"
                  : "text-[13px] font-semibold text-ink leading-5";
            return (
              <View key={index}>
                {renderInline(block.text, headingStyle)}
              </View>
            );
          }

          case "paragraph":
            return <View key={index}>{renderInline(block.text)}</View>;

          case "bulletList":
            return (
              <View key={index} className="gap-1.5">
                {block.items.map((item, itemIdx) => (
                  <View
                    key={itemIdx}
                    className="flex-row items-start gap-2"
                    style={{ paddingLeft: Math.min(item.indent, 3) * 12 }}
                  >
                    <Text className="text-[13px] leading-5 font-bold text-ai">
                      •
                    </Text>
                    <View className="flex-1">{renderInline(item.text)}</View>
                  </View>
                ))}
              </View>
            );

          case "orderedList":
            return (
              <View key={index} className="gap-1.5">
                {block.items.map((item, itemIdx) => (
                  <View key={itemIdx} className="flex-row items-start gap-2">
                    <Text className="text-[13px] leading-5 font-semibold text-ink-2 min-w-[18px]">
                      {item.number}.
                    </Text>
                    <View className="flex-1">{renderInline(item.text)}</View>
                  </View>
                ))}
              </View>
            );

          case "blockquote":
            return (
              <View
                key={index}
                className="border-l-2 border-line pl-3 py-0.5 gap-1"
              >
                {block.lines.map((line, lineIdx) => (
                  <View key={lineIdx}>
                    {renderInline(line, "text-[13px] leading-5 text-ink-2")}
                  </View>
                ))}
              </View>
            );

          case "codeBlock":
            return (
              <ScrollView
                key={index}
                horizontal
                showsHorizontalScrollIndicator={false}
                className="rounded-lg bg-canvas border border-line p-2.5"
              >
                <Text className="font-mono text-[12px] leading-5 text-ink">
                  {block.code}
                </Text>
              </ScrollView>
            );

          case "hr":
            return <View key={index} className="h-[1px] bg-line my-1" />;

          case "table":
            return (
              <ScrollView
                key={index}
                horizontal
                showsHorizontalScrollIndicator={true}
                className="rounded-lg border border-line bg-surface"
              >
                <View>
                  <View className="flex-row bg-canvas border-b border-line">
                    {block.headers.map((header, colIdx) => (
                      <View
                        key={colIdx}
                        className={`w-[128px] px-2.5 py-2 ${
                          colIdx < block.headers.length - 1
                            ? "border-r border-line"
                            : ""
                        }`}
                      >
                        {renderInline(
                          header,
                          "text-[12px] leading-4 font-semibold text-ink",
                        )}
                      </View>
                    ))}
                  </View>
                  {block.rows.map((row, rowIdx) => (
                    <View
                      key={rowIdx}
                      className={`flex-row ${
                        rowIdx < block.rows.length - 1
                          ? "border-b border-line"
                          : ""
                      }`}
                    >
                      {row.map((cell, colIdx) => (
                        <View
                          key={colIdx}
                          className={`w-[128px] px-2.5 py-2 ${
                            colIdx < row.length - 1
                              ? "border-r border-line"
                              : ""
                          }`}
                        >
                          {renderInline(
                            cell,
                            "text-[12px] leading-4 text-ink-2",
                          )}
                        </View>
                      ))}
                    </View>
                  ))}
                </View>
              </ScrollView>
            );

          case "linkButton": {
            const safeHref = getSafeExternalUrl(block.href);
            if (!safeHref) {
              return (
                <Text key={index} className="text-[13px] leading-5 text-ink">
                  {block.label}
                </Text>
              );
            }

            const trimmedLabel = block.label.trim();
            const isProductLink = trimmedLabel === "Xem chi tiết";
            const displayLabel =
              trimmedLabel === safeHref || /^https?:\/\//i.test(trimmedLabel)
                ? "Mở liên kết"
                : trimmedLabel;

            return (
              <View key={index} className="items-start pt-0.5">
                <Pressable
                  onPress={() => handleOpenLink(safeHref)}
                  accessibilityRole="button"
                  accessibilityLabel={
                    isProductLink ? "Xem chi tiết sản phẩm" : displayLabel
                  }
                  className="flex-row items-center gap-1.5 rounded-lg border border-line bg-surface-subtle px-3 py-2 active:bg-ai-soft"
                >
                  <ExternalLink size={14} color="#1E1E24" strokeWidth={2} />
                  <Text className="text-xs font-semibold text-ink">
                    {isProductLink ? "Xem chi tiết" : displayLabel}
                  </Text>
                </Pressable>
              </View>
            );
          }
        }
      })}
    </View>
  );
}

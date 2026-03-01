import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  ActivityIndicator,
  Share,
  LayoutChangeEvent,
  Linking,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Animated, { FadeInDown } from "react-native-reanimated";

const DK = {
  bg: "#0B1622",
  card: "#131E2E",
  cardLight: "#1A2A3E",
  accent: "#00D4AA",
  accentDim: "rgba(0,212,170,0.15)",
  blue: "#45B7D1",
  blueDim: "rgba(69,183,209,0.15)",
  purple: "#9B7DFF",
  purpleDim: "rgba(155,125,255,0.15)",
  orange: "#F59E0B",
  orangeDim: "rgba(245,158,11,0.15)",
  red: "#E74C3C",
  redDim: "rgba(231,76,60,0.15)",
  white: "#FFFFFF",
  textPrimary: "#E8EDF2",
  textSecondary: "#8899AA",
  textDim: "#5A6B7D",
  border: "#1E2D3D",
  chipBg: "#1A2A3E",
  chipActive: "#00D4AA",
};

const FILTER_TABS = ["Overview", "Roadmap", "Courses", "Projects", "Strategy"] as const;
type FilterTab = typeof FILTER_TABS[number];

interface SubSection {
  heading: string;
  lines: string[];
}

interface BlockData {
  type: "header" | "phase" | "section" | "text";
  heading?: string;
  lines: string[];
  subsections: SubSection[];
  difficulty?: string;
  timeline?: string;
}

const PHASE_COLORS = [DK.accent, DK.blue, DK.purple, DK.orange, DK.red, "#4ECDC4"];

export default function ResultsScreen() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;
  const { analysisId } = useLocalSearchParams<{ analysisId: string }>();
  const [roadmapText, setRoadmapText] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [dreamJob, setDreamJob] = useState<string>("");
  const [activeFilter, setActiveFilter] = useState<FilterTab>("Overview");
  const scrollRef = useRef<ScrollView>(null);
  const blockPositions = useRef<Record<number, number>>({});

  useEffect(() => {
    loadResult();
  }, [analysisId]);

  const loadResult = async () => {
    try {
      if (!analysisId) {
        setLoadFailed(true);
        return;
      }
      const saved = await AsyncStorage.getItem("career_analyses");
      if (saved) {
        const analyses = JSON.parse(saved);
        const found = analyses.find((a: any) => a.id === analysisId);
        if (found) {
          if (typeof found.result === "string") {
            setRoadmapText(found.result);
          } else {
            setRoadmapText(JSON.stringify(found.result, null, 2));
          }
          setDreamJob(found.dreamJob || "");
          return;
        }
      }
      setLoadFailed(true);
    } catch {
      setLoadFailed(true);
    }
  };

  const handleShare = async () => {
    if (!roadmapText) return;
    try {
      await Share.share({
        message: roadmapText,
        title: `${dreamJob} Career Roadmap`,
      });
    } catch {}
  };

  const onBlockLayout = useCallback((index: number, e: LayoutChangeEvent) => {
    blockPositions.current[index] = e.nativeEvent.layout.y;
  }, []);

  useEffect(() => {
    if (loadFailed) {
      router.replace("/");
    }
  }, [loadFailed]);

  if (!roadmapText) {
    return (
      <View style={[s.container, { alignItems: "center", justifyContent: "center" }]}>
        <ActivityIndicator size="large" color={DK.accent} />
      </View>
    );
  }

  const blocks = parseRoadmapBlocks(roadmapText);

  const filteredBlocks = blocks.filter(b => {
    if (activeFilter === "Overview") {
      if (b.type === "header") return true;
      if (b.type === "phase") return true;
      return false;
    }
    if (activeFilter === "Roadmap") {
      if (b.type === "header") return true;
      if (b.type === "phase") return true;
      return false;
    }
    if (activeFilter === "Courses") {
      if (b.type === "header") return true;
      if (b.type === "phase") {
        return b.subsections.some(sub => /course|resource/i.test(sub.heading));
      }
      if (b.type === "section") {
        const h = (b.heading || "").toLowerCase();
        return h.includes("resource") || h.includes("course") || h.includes("learning") || h.includes("free");
      }
      return false;
    }
    if (activeFilter === "Projects") {
      if (b.type === "header") return true;
      if (b.type === "phase") {
        return b.subsections.some(sub => /project/i.test(sub.heading));
      }
      if (b.type === "section") {
        const h = (b.heading || "").toLowerCase();
        return h.includes("project") || h.includes("portfolio");
      }
      return false;
    }
    if (activeFilter === "Strategy") {
      if (b.type === "header") return true;
      if (b.type === "section") {
        const h = (b.heading || "").toLowerCase();
        return h.includes("earn") || h.includes("daily") || h.includes("study") || h.includes("portfolio") || h.includes("checklist") || h.includes("intern") || h.includes("strateg") || h.includes("resource") || h.includes("free") || h.includes("mistake") || h.includes("avoid");
      }
      return false;
    }
    return true;
  });

  return (
    <View style={s.container}>
      <View style={[s.header, { paddingTop: insets.top + webTopInset + 8 }]}>
        <Pressable onPress={() => router.replace("/")} style={({ pressed }) => [s.headerBtn, { opacity: pressed ? 0.7 : 1 }]}>
          <Ionicons name="arrow-back" size={22} color={DK.white} />
        </Pressable>
        <Text style={s.headerTitle} numberOfLines={1}>Your Career Roadmap</Text>
        <Pressable onPress={handleShare} style={({ pressed }) => [s.headerBtn, { opacity: pressed ? 0.7 : 1 }]}>
          <Ionicons name="grid-outline" size={20} color={DK.white} />
        </Pressable>
      </View>

      <View style={s.filterRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterScroll}>
          {FILTER_TABS.map((tab) => {
            const isActive = activeFilter === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setActiveFilter(tab)}
                style={[
                  s.filterChip,
                  {
                    backgroundColor: isActive ? DK.accent : "transparent",
                    borderColor: isActive ? DK.accent : DK.border,
                  },
                ]}
              >
                <Ionicons
                  name={
                    tab === "Overview" ? "apps-outline" :
                    tab === "Roadmap" ? "map-outline" :
                    tab === "Courses" ? "book-outline" :
                    tab === "Projects" ? "folder-outline" :
                    "trophy-outline"
                  }
                  size={14}
                  color={isActive ? DK.bg : DK.textSecondary}
                  style={{ marginRight: 5 }}
                />
                <Text style={[s.filterText, { color: isActive ? DK.bg : DK.textSecondary }]}>{tab}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        ref={scrollRef}
        style={s.scrollView}
        contentContainerStyle={[s.scrollContent, { paddingBottom: insets.bottom + webBottomInset + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.duration(400)} style={{ gap: 16 }}>
          {filteredBlocks.map((block, i) => (
            <View key={i} onLayout={(e) => onBlockLayout(i, e)}>
              <RoadmapBlock block={block} index={i} filterMode={activeFilter} />
            </View>
          ))}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

function parseRoadmapBlocks(text: string): BlockData[] {
  const lines = text.split("\n");
  const blocks: BlockData[] = [];
  let currentBlock: BlockData | null = null;
  let currentSub: SubSection | null = null;

  const flushSub = () => {
    if (currentSub && currentBlock) {
      currentSub.lines = currentSub.lines.filter(l => l.trim() !== "");
      if (currentSub.lines.length > 0) {
        currentBlock.subsections.push(currentSub);
      }
    }
    currentSub = null;
  };

  const flushBlock = () => {
    flushSub();
    if (currentBlock) {
      currentBlock.lines = currentBlock.lines.filter(l => l.trim() !== "");
      if (currentBlock.heading || currentBlock.lines.length > 0 || currentBlock.subsections.length > 0) {
        blocks.push(currentBlock);
      }
    }
    currentBlock = null;
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed === "---") continue;

    const cleanedMd = trimmed.replace(/^#+\s*/, "").replace(/^\*\*/, "").replace(/\*\*$/, "").trim();

    if (/header\s*card/i.test(trimmed) && blocks.length === 0) {
      flushBlock();
      currentBlock = { type: "header", heading: "", lines: [], subsections: [] };
      continue;
    }

    if (blocks.length === 0 && !currentBlock && cleanedMd.length > 0) {
      flushBlock();
      currentBlock = { type: "header", heading: cleanedMd, lines: [], subsections: [] };
      continue;
    }

    const isPhase = /phase\s*\d/i.test(trimmed);
    if (isPhase && (trimmed.startsWith("##") || trimmed.startsWith("**"))) {
      flushBlock();
      const diffMatch = trimmed.match(/difficulty:\s*(\w+)/i);
      const timeMatch = cleanedMd.match(/\(([^)]*(?:week|month|day)[^)]*)\)/i);
      currentBlock = {
        type: "phase",
        heading: cleanedMd,
        lines: [],
        subsections: [],
        difficulty: diffMatch ? diffMatch[1] : undefined,
        timeline: timeMatch ? timeMatch[1] : undefined,
      };
      continue;
    }

    if (trimmed.startsWith("## ") && !isPhase) {
      const h2 = cleanedMd;
      if (h2.length > 0 && h2.length < 100) {
        if (/header\s*card/i.test(h2) && blocks.length === 0) {
          flushBlock();
          currentBlock = { type: "header", heading: "", lines: [], subsections: [] };
          continue;
        }
        if (/roadmap\s*phases/i.test(h2)) continue;
        flushBlock();
        currentBlock = { type: "section", heading: h2, lines: [], subsections: [] };
        continue;
      }
    }

    if (trimmed.startsWith("### ") && currentBlock) {
      flushSub();
      const subHeading = trimmed.replace(/^###\s*/, "").replace(/^\*\*/, "").replace(/\*\*$/, "").trim();
      currentSub = { heading: subHeading, lines: [] };
      continue;
    }

    if (currentSub) {
      currentSub.lines.push(trimmed);
    } else if (currentBlock) {
      currentBlock.lines.push(trimmed);
    } else {
      currentBlock = { type: "text", lines: [trimmed], subsections: [] };
    }
  }

  flushBlock();
  return blocks;
}

function RoadmapBlock({ block, index, filterMode }: { block: BlockData; index: number; filterMode: FilterTab }) {
  if (block.type === "header") {
    return (
      <View style={c.headerCard}>
        {block.heading ? <Text style={c.headerTitle}>{stripMd(block.heading)}</Text> : null}
        {block.lines.map((line, i) => (
          <Text key={i} style={c.headerSub}>{stripMd(line)}</Text>
        ))}
      </View>
    );
  }

  if (block.type === "phase") {
    return <PhaseCard block={block} index={index} filterMode={filterMode} />;
  }

  if (block.type === "section") {
    return <SectionCard block={block} />;
  }

  return (
    <View style={{ paddingHorizontal: 4, gap: 6 }}>
      {block.lines.map((line, i) => (
        <Text key={i} style={c.bodyText}>{stripMd(line)}</Text>
      ))}
    </View>
  );
}

function PhaseCard({ block, index, filterMode }: { block: BlockData; index: number; filterMode: FilterTab }) {
  const [expanded, setExpanded] = useState(true);
  const phaseNum = block.heading?.match(/phase\s*(\d)/i);
  const num = phaseNum ? parseInt(phaseNum[1]) : index;
  const color = PHASE_COLORS[(num - 1) % PHASE_COLORS.length];

  const title = block.heading
    ?.replace(/^phase\s*\d\s*[—–\-:]\s*/i, "")
    .replace(/\(.*?\)/g, "")
    .replace(/\|.*$/g, "")
    .replace(/\*\*/g, "")
    .trim() || "";

  const filteredSubs = filterMode === "Overview"
    ? block.subsections
    : filterMode === "Roadmap"
    ? block.subsections.filter(sub => /tool|technolog|what to learn/i.test(sub.heading))
    : filterMode === "Courses"
    ? block.subsections.filter(sub => /course|resource/i.test(sub.heading))
    : filterMode === "Projects"
    ? block.subsections.filter(sub => /project/i.test(sub.heading))
    : block.subsections;

  return (
    <View style={c.phaseCard}>
      <Pressable
        onPress={() => setExpanded(prev => !prev)}
        style={({ pressed }) => [c.phaseHeader, { opacity: pressed ? 0.8 : 1 }]}
      >
        <View style={[c.phaseNumBadge, { backgroundColor: color + "25", borderColor: color }]}>
          <Text style={[c.phaseNumText, { color }]}>{num}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={c.phaseTitle} numberOfLines={2}>{title}</Text>
          {block.timeline && <Text style={c.phaseTimeline}>{block.timeline}</Text>}
        </View>
        <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={20} color={DK.textDim} />
      </Pressable>

      {expanded && (
        <View style={c.phaseBody}>
          {block.lines.map((line, i) => (
            <Text key={`bl${i}`} style={c.bodyText}>{stripMd(line)}</Text>
          ))}
          {filteredSubs.map((sub, si) => (
            <SubSectionRenderer key={`sub${si}`} sub={sub} color={color} />
          ))}
        </View>
      )}
    </View>
  );
}

function SubSectionRenderer({ sub, color }: { sub: SubSection; color: string }) {
  const heading = sub.heading.toLowerCase();

  if (heading.includes("what to learn")) {
    const items = sub.lines
      .map(l => l.replace(/^[-•*]\s*/, "").replace(/\*\*/g, "").trim())
      .filter(t => t.length > 0);

    return (
      <View style={c.subBlock}>
        <View style={c.subTitleRow}>
          <Ionicons name="bulb-outline" size={14} color={DK.accent} />
          <Text style={c.subTitle}>WHAT TO LEARN</Text>
        </View>
        {items.map((item, i) => (
          <View key={i} style={c.bulletRow}>
            <View style={[c.bulletDot, { backgroundColor: DK.accent }]} />
            <Text style={c.bodyText}>{item}</Text>
          </View>
        ))}
      </View>
    );
  }

  if (heading.includes("tool") || heading.includes("technolog")) {
    const toolEntries: { name: string; learns: string[] }[] = [];
    for (const line of sub.lines) {
      const cleaned = line.replace(/^[-•*]\s*/, "").replace(/\*\*/g, "").trim();
      if (!cleaned) continue;
      const toolMatch = cleaned.match(/^Tool:\s*(.+?)\s*\|\s*Learn:\s*(.+)/i);
      if (toolMatch) {
        const name = toolMatch[1].trim();
        const learns = toolMatch[2].split(",").map(s => s.trim()).filter(s => s.length > 0);
        toolEntries.push({ name, learns });
      } else {
        toolEntries.push({ name: cleaned, learns: [] });
      }
    }

    return (
      <View style={c.subBlock}>
        <View style={c.subTitleRow}>
          <Ionicons name="construct-outline" size={14} color={DK.blue} />
          <Text style={[c.subTitle, { color: DK.blue }]}>TOOLS & TECHNOLOGIES</Text>
        </View>
        {toolEntries.map((entry, i) => (
          <View key={i} style={c.toolCard}>
            <View style={c.toolHeaderRow}>
              <View style={c.toolNumBadge}>
                <Text style={c.toolNumText}>{i + 1}</Text>
              </View>
              <Text style={c.toolName}>{entry.name}</Text>
            </View>
            {entry.learns.length > 0 && (
              <View style={c.toolLearnWrap}>
                {entry.learns.map((l, li) => (
                  <View key={li} style={c.toolLearnRow}>
                    <Ionicons name="checkmark-circle" size={13} color={DK.accent} />
                    <Text style={c.toolLearnText}>{l}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        ))}
      </View>
    );
  }

  if (heading.includes("skill")) {
    const skills = sub.lines
      .join(", ")
      .split(/[,\n]/)
      .map(s => s.replace(/^[-•*]\s*/, "").replace(/\*\*/g, "").trim())
      .filter(s => s.length > 0 && s.length < 40);

    return (
      <View style={c.subBlock}>
        <View style={c.subTitleRow}>
          <Ionicons name="code-slash-outline" size={14} color={DK.accent} />
          <Text style={c.subTitle}>SKILLS</Text>
        </View>
        <View style={c.skillChipWrap}>
          {skills.map((skill, i) => (
            <View key={i} style={c.skillChip}>
              <Text style={c.skillChipText}>{skill}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (heading.includes("course") || heading.includes("resource")) {
    return (
      <View style={c.subBlock}>
        <View style={c.subTitleRow}>
          <Ionicons name="book-outline" size={14} color={DK.blue} />
          <Text style={[c.subTitle, { color: DK.blue }]}>COURSES</Text>
        </View>
        {sub.lines.map((line, i) => {
          const cleaned = line.replace(/^[-•*]\s*/, "").replace(/\*\*/g, "").trim();
          const isFree = /^free/i.test(cleaned);
          const courseName = cleaned.replace(/^(FREE|PAID)[:\s]*/i, "").trim();
          const searchQuery = encodeURIComponent(courseName || cleaned);
          return (
            <Pressable
              key={i}
              style={({ pressed }) => [c.courseRow, { opacity: pressed ? 0.6 : 1 }]}
              onPress={() => Linking.openURL(`https://www.google.com/search?q=${searchQuery}+course`)}
            >
              {isFree && <View style={c.freeBadge}><Text style={c.freeBadgeText}>FREE</Text></View>}
              {!isFree && /^paid/i.test(cleaned) && <View style={c.paidBadge}><Text style={c.paidBadgeText}>PAID</Text></View>}
              <Text style={c.courseText} numberOfLines={1}>{courseName || cleaned}</Text>
              <Ionicons name="open-outline" size={14} color={DK.blue} />
            </Pressable>
          );
        })}
      </View>
    );
  }

  if (heading.includes("project")) {
    return (
      <View style={c.subBlock}>
        <View style={c.subTitleRow}>
          <Ionicons name="folder-outline" size={14} color={DK.purple} />
          <Text style={[c.subTitle, { color: DK.purple }]}>PROJECTS</Text>
        </View>
        {renderProjectLines(sub.lines)}
      </View>
    );
  }

  if (heading.includes("weekly") || heading.includes("plan") || heading.includes("milestone") || heading.includes("mini-goal") || heading.includes("mini goal")) {
    const isMilestone = heading.includes("milestone");
    return (
      <View style={c.subBlock}>
        <View style={c.subTitleRow}>
          <Ionicons name={isMilestone ? "trophy-outline" : "calendar-outline"} size={14} color={DK.orange} />
          <Text style={[c.subTitle, { color: DK.orange }]}>{isMilestone ? "MILESTONE" : "WEEKLY PLAN"}</Text>
        </View>
        {sub.lines.map((line, i) => {
          const cleaned = line.replace(/^[-•*]\s*/, "").replace(/\*\*/g, "").trim();
          if (isMilestone || heading.includes("milestone")) {
            return (
              <View key={i} style={c.milestoneRow}>
                <Ionicons name="flag" size={14} color={DK.orange} />
                <Text style={c.milestoneText}>{cleaned}</Text>
              </View>
            );
          }
          return (
            <View key={i} style={c.weekRow}>
              <View style={c.weekDot} />
              <Text style={c.bodyText}>{cleaned}</Text>
            </View>
          );
        })}
      </View>
    );
  }

  return (
    <View style={c.subBlock}>
      <View style={c.subTitleRow}>
        <Ionicons name="ellipse-outline" size={14} color={color} />
        <Text style={[c.subTitle, { color }]}>{sub.heading.toUpperCase()}</Text>
      </View>
      {sub.lines.map((line, i) => {
        const cleaned = line.replace(/^[-•*]\s*/, "").replace(/\*\*/g, "").trim();
        return (
          <View key={i} style={c.bulletRow}>
            <View style={[c.bulletDot, { backgroundColor: color }]} />
            <Text style={c.bodyText}>{cleaned}</Text>
          </View>
        );
      })}
    </View>
  );
}

function renderProjectLines(lines: string[]) {
  const projects: { title: string; desc: string }[] = [];
  let currentTitle = "";

  for (const line of lines) {
    const cleaned = line.replace(/^[-•*]\s*/, "").trim();
    const boldMatch = cleaned.match(/^\*\*(.*?)\*\*$/);
    if (boldMatch) {
      if (currentTitle) projects.push({ title: currentTitle, desc: "" });
      currentTitle = boldMatch[1];
    } else if (currentTitle) {
      projects.push({ title: currentTitle, desc: cleaned.replace(/\*\*/g, "") });
      currentTitle = "";
    } else {
      projects.push({ title: cleaned.replace(/\*\*/g, ""), desc: "" });
    }
  }
  if (currentTitle) projects.push({ title: currentTitle, desc: "" });

  if (projects.length === 0) {
    return lines.map((line, i) => (
      <View key={i} style={c.projectCard}>
        <Text style={c.projectTitle}>{stripMd(line)}</Text>
      </View>
    ));
  }

  return projects.map((p, i) => (
    <View key={i} style={c.projectCard}>
      <Text style={c.projectTitle}>{p.title}</Text>
      {p.desc ? <Text style={c.projectDesc}>{p.desc}</Text> : null}
    </View>
  ));
}

function SectionCard({ block }: { block: BlockData }) {
  const [expanded, setExpanded] = useState(false);
  const heading = block.heading || "";
  const lower = heading.toLowerCase();
  let icon: string = "document-text-outline";
  let color = DK.accent;

  if (lower.includes("earn")) { icon = "cash-outline"; color = DK.orange; }
  else if (lower.includes("daily") || lower.includes("study")) { icon = "time-outline"; color = DK.blue; }
  else if (lower.includes("portfolio") || lower.includes("checklist")) { icon = "briefcase-outline"; color = DK.purple; }
  else if (lower.includes("internship") || lower.includes("strategy")) { icon = "rocket-outline"; color = DK.red; }
  else if (lower.includes("resource") || lower.includes("free")) { icon = "library-outline"; color = DK.accent; }
  else if (lower.includes("mistake") || lower.includes("avoid")) { icon = "warning-outline"; color = DK.orange; }

  return (
    <View style={c.sectionCard}>
      <Pressable
        onPress={() => setExpanded(prev => !prev)}
        style={({ pressed }) => [c.sectionHeader, { opacity: pressed ? 0.8 : 1 }]}
      >
        <Ionicons name={icon as any} size={18} color={color} />
        <Text style={c.sectionTitle} numberOfLines={1}>{heading}</Text>
        <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={18} color={DK.textDim} />
      </Pressable>
      {expanded && (
        <View style={c.sectionBody}>
          {block.lines.map((line, i) => {
            const cleaned = line.replace(/^[-•*]\s*/, "").replace(/\*\*/g, "").trim();
            const isResource = lower.includes("resource") || lower.includes("free") || lower.includes("course");
            if (isResource && cleaned.length > 0) {
              const searchQuery = encodeURIComponent(cleaned);
              return (
                <Pressable
                  key={i}
                  style={({ pressed }) => [c.bulletRow, { opacity: pressed ? 0.6 : 1 }]}
                  onPress={() => Linking.openURL(`https://www.google.com/search?q=${searchQuery}`)}
                >
                  <View style={[c.bulletDot, { backgroundColor: color }]} />
                  <Text style={[c.bodyText, { flex: 1, color: DK.blue }]}>{cleaned}</Text>
                  <Ionicons name="open-outline" size={13} color={DK.blue} />
                </Pressable>
              );
            }
            return (
              <View key={i} style={c.bulletRow}>
                <View style={[c.bulletDot, { backgroundColor: color }]} />
                <Text style={c.bodyText}>{cleaned}</Text>
              </View>
            );
          })}
          {block.subsections.map((sub, si) => (
            <SubSectionRenderer key={si} sub={sub} color={color} />
          ))}
        </View>
      )}
    </View>
  );
}

function stripMd(text: string): string {
  return text.replace(/\*\*(.*?)\*\*/g, "$1").replace(/__(.*?)__/g, "$1").replace(/^#+\s*/, "");
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: DK.bg },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: DK.bg,
  },
  headerBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: DK.white,
    flex: 1,
    textAlign: "center" as const,
  },
  filterRow: {
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: DK.border,
  },
  filterScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  scrollView: { flex: 1 },
  scrollContent: { padding: 16 },
});

const c = StyleSheet.create({
  headerCard: {
    backgroundColor: DK.card,
    borderRadius: 16,
    padding: 20,
    gap: 8,
    borderWidth: 1,
    borderColor: DK.border,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: DK.white,
    lineHeight: 28,
  },
  headerSub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: DK.textSecondary,
    lineHeight: 22,
  },
  phaseCard: {
    backgroundColor: DK.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DK.border,
    overflow: "hidden" as const,
  },
  phaseHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    padding: 16,
    gap: 12,
  },
  phaseNumBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  phaseNumText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  phaseTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: DK.white,
    lineHeight: 22,
  },
  phaseTimeline: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: DK.textDim,
    marginTop: 2,
  },
  phaseBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 14,
  },
  subBlock: {
    gap: 8,
  },
  subTitleRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 6,
    marginBottom: 2,
  },
  subTitle: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
    color: DK.accent,
    letterSpacing: 1,
  },
  skillChipWrap: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 8,
  },
  skillChip: {
    backgroundColor: DK.cardLight,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: DK.border,
  },
  skillChipText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: DK.textPrimary,
  },
  courseRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
    paddingVertical: 6,
  },
  freeBadge: {
    backgroundColor: DK.accentDim,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  freeBadgeText: {
    fontSize: 9,
    fontFamily: "Inter_700Bold",
    color: DK.accent,
    letterSpacing: 0.5,
  },
  paidBadge: {
    backgroundColor: DK.orangeDim,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  paidBadgeText: {
    fontSize: 9,
    fontFamily: "Inter_700Bold",
    color: DK.orange,
    letterSpacing: 0.5,
  },
  courseText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: DK.textPrimary,
    flex: 1,
  },
  projectCard: {
    backgroundColor: DK.cardLight,
    borderRadius: 10,
    padding: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: DK.border,
  },
  projectTitle: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    color: DK.white,
  },
  projectDesc: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: DK.textSecondary,
    lineHeight: 18,
  },
  toolCard: {
    backgroundColor: DK.cardLight,
    borderRadius: 12,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: DK.border,
  },
  toolHeaderRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
  },
  toolNumBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: DK.blueDim,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  toolNumText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
    color: DK.blue,
  },
  toolName: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    color: DK.white,
    flex: 1,
  },
  toolLearnWrap: {
    gap: 6,
    paddingLeft: 36,
  },
  toolLearnRow: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: 6,
  },
  toolLearnText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: DK.textSecondary,
    flex: 1,
    lineHeight: 18,
  },
  weekRow: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: 10,
    paddingVertical: 2,
  },
  weekDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: DK.accent,
    marginTop: 6,
  },
  milestoneRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
    backgroundColor: DK.orangeDim,
    borderRadius: 10,
    padding: 12,
  },
  milestoneText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: DK.orange,
    flex: 1,
  },
  bulletRow: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: 10,
    paddingVertical: 2,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 6,
  },
  bodyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: DK.textPrimary,
    lineHeight: 20,
    flex: 1,
  },
  sectionCard: {
    backgroundColor: DK.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DK.border,
    overflow: "hidden" as const,
  },
  sectionHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    padding: 16,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    color: DK.white,
    flex: 1,
  },
  sectionBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 8,
  },
});

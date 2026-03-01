import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Image,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import Animated, {
  FadeInDown,
  FadeInUp,
} from "react-native-reanimated";
import Colors from "@/constants/colors";

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Colors.gradientStart, Colors.gradientEnd, '#2A7AB5']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      <View style={[styles.topBar, { paddingTop: insets.top + webTopInset + 12 }]}>
        <Pressable
          onPress={() => router.push("/history")}
          style={({ pressed }) => [
            styles.historyBtn,
            { opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Feather name="clock" size={22} color={Colors.white} />
        </Pressable>
      </View>

      <View style={styles.content}>
        <Animated.View entering={FadeInUp.delay(200).duration(600)} style={styles.iconContainer}>
          <Image
            source={require("@/assets/images/logo.png")}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </Animated.View>

        <Animated.Text entering={FadeInUp.delay(400).duration(600)} style={styles.title}>
          AI Career Roadmap
        </Animated.Text>

        <Animated.Text entering={FadeInUp.delay(500).duration(600)} style={styles.subtitle}>
          Your AI-powered career compass. Get a personalized roadmap to your dream tech job.
        </Animated.Text>

        <Animated.View entering={FadeInDown.delay(700).duration(600)} style={styles.features}>
          <FeatureRow icon="trending-up" text="Personalized career roadmap" />
          <FeatureRow icon="code" text="Skill gap analysis" />
          <FeatureRow icon="briefcase" text="Job-ready project ideas" />
          <FeatureRow icon="calendar" text="Daily & weekly study plans" />
        </Animated.View>
      </View>

      <Animated.View
        entering={FadeInDown.delay(900).duration(600)}
        style={[styles.bottomSection, { paddingBottom: insets.bottom + webBottomInset + 20 }]}
      >
        <Pressable
          onPress={() => router.push("/form")}
          style={({ pressed }) => [
            styles.startButton,
            { transform: [{ scale: pressed ? 0.97 : 1 }] },
          ]}
        >
          <Text style={styles.startButtonText}>Get Started</Text>
          <Ionicons name="arrow-forward" size={20} color={Colors.primary} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

function FeatureRow({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={styles.featureRow}>
      <View style={styles.featureIcon}>
        <Feather name={icon as any} size={18} color={Colors.accent} />
      </View>
      <Text style={styles.featureText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingHorizontal: 20,
  },
  historyBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  iconContainer: {
    marginBottom: 24,
  },
  logoImage: {
    width: 140,
    height: 140,
    borderRadius: 20,
  },
  title: {
    fontSize: 36,
    fontFamily: "Inter_700Bold",
    color: Colors.white,
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.8)",
    textAlign: "center",
    lineHeight: 24,
    maxWidth: 320,
    marginBottom: 40,
  },
  features: {
    gap: 16,
    width: "100%",
    maxWidth: 320,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  featureIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(0, 212, 170, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  featureText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
    color: "rgba(255,255,255,0.9)",
  },
  bottomSection: {
    paddingHorizontal: 24,
  },
  startButton: {
    backgroundColor: Colors.accent,
    height: 56,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  startButtonText: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    color: Colors.primary,
  },
});

import React, { useState, useMemo, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  Platform,
  ActivityIndicator,
  Alert,
  ScrollView,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, Feather } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as Haptics from "expo-haptics";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { fetch } from "expo/fetch";
import { getApiUrl } from "@/lib/query-client";
import Animated, { FadeIn } from "react-native-reanimated";
import Colors from "@/constants/colors";

const STEPS = [
  { key: "basic", title: "Tell us about yourself", icon: "person" },
  { key: "career", title: "Your dream career", icon: "rocket" },
  { key: "skills", title: "Your current skills", icon: "code-slash" },
  { key: "resources", title: "Your learning capacity", icon: "time" },
  { key: "roadmap", title: "Your learning roadmap", icon: "map" },
  { key: "review", title: "Review your profile", icon: "checkmark-circle" },
];

const DEGREES = ["B.Tech", "BSc", "BCA", "MCA", "MSc", "M.Tech", "Diploma", "PhD", "Other"];

const EDUCATION_DEGREES_MAP: Record<string, string[]> = {
  "School": ["Other"],
  "Diploma": ["Diploma", "Other"],
  "Bachelor's": ["B.Tech", "BSc", "BCA", "Other"],
  "Master's": ["M.Tech", "MSc", "MCA", "Other"],
  "Graduate": ["B.Tech", "BSc", "BCA", "M.Tech", "MSc", "MCA", "PhD", "Diploma", "Other"],
};

const DEGREE_FIELDS_MAP: Record<string, string[]> = {
  "B.Tech": ["Computer Science", "Information Technology", "Electronics", "Electrical Engineering", "Mechanical Engineering", "Civil Engineering", "Data Science", "Artificial Intelligence", "Software Engineering", "Biotechnology", "Other"],
  "BSc": ["Computer Science", "Information Technology", "Mathematics", "Physics", "Data Science", "Statistics", "Biotechnology", "Chemistry", "Other"],
  "BCA": ["Computer Science", "Information Technology", "Data Science", "Software Engineering", "Other"],
  "MCA": ["Computer Science", "Information Technology", "Data Science", "Artificial Intelligence", "Software Engineering", "Other"],
  "MSc": ["Computer Science", "Information Technology", "Mathematics", "Physics", "Data Science", "Artificial Intelligence", "Statistics", "Biotechnology", "Chemistry", "Other"],
  "M.Tech": ["Computer Science", "Information Technology", "Electronics", "Electrical Engineering", "Data Science", "Artificial Intelligence", "Software Engineering", "Mechanical Engineering", "Civil Engineering", "Other"],
  "Diploma": ["Computer Science", "Information Technology", "Electronics", "Electrical Engineering", "Mechanical Engineering", "Civil Engineering", "Other"],
  "PhD": ["Computer Science", "Information Technology", "Mathematics", "Physics", "Data Science", "Artificial Intelligence", "Software Engineering", "Biotechnology", "Other"],
};

const FIELDS_OF_STUDY = [
  "Computer Science", "Information Technology", "Electronics", "Electrical Engineering",
  "Mechanical Engineering", "Civil Engineering", "Mathematics", "Physics",
  "Data Science", "Artificial Intelligence", "Software Engineering",
  "Biotechnology", "Commerce", "Business Administration", "Other",
];
const EDUCATION_LEVELS = ["School", "Diploma", "Bachelor's", "Master's", "Graduate"];
const CURRENT_YEARS = ["1st Year", "2nd Year", "3rd Year", "Final Year", "Completed"];
const DREAM_JOBS = [
  "AI Engineer", "Data Scientist", "ML Engineer", "Software Engineer",
  "Full Stack Developer", "Backend Engineer", "Frontend Engineer",
  "DevOps Engineer", "Cybersecurity Analyst", "Cloud Architect",
  "Mobile Developer", "Blockchain Developer", "Game Developer", "Product Manager", "Other",
];

const FIELD_DREAM_JOBS_MAP: Record<string, string[]> = {
  "Computer Science": ["Software Engineer", "Full Stack Developer", "Backend Engineer", "Frontend Engineer", "AI Engineer", "Data Scientist", "ML Engineer", "AI/ML", "DevOps Engineer", "Cybersecurity Analyst", "Cloud Architect", "Mobile Developer", "Blockchain Developer", "Game Developer", "Product Manager", "Other"],
  "Information Technology": ["Software Engineer", "Full Stack Developer", "Backend Engineer", "Frontend Engineer", "DevOps Engineer", "Cybersecurity Analyst", "Cloud Architect", "Product Manager", "Other"],
  "Electronics": ["Software Engineer", "DevOps Engineer", "Cloud Architect", "Mobile Developer", "Game Developer", "Other"],
  "Electrical Engineering": ["Software Engineer", "DevOps Engineer", "Cloud Architect", "Other"],
  "Mechanical Engineering": ["Software Engineer", "DevOps Engineer", "Product Manager", "Game Developer", "Other"],
  "Civil Engineering": ["Software Engineer", "Product Manager", "Other"],
  "Mathematics": ["Data Scientist", "ML Engineer", "AI Engineer", "Software Engineer", "Backend Engineer", "Blockchain Developer", "Other"],
  "Physics": ["Data Scientist", "ML Engineer", "AI Engineer", "Software Engineer", "Game Developer", "Other"],
  "Data Science": ["Data Scientist", "ML Engineer", "AI Engineer", "Software Engineer", "Backend Engineer", "Full Stack Developer", "Other"],
  "Artificial Intelligence": ["AI Engineer", "ML Engineer", "Data Scientist", "Software Engineer", "Backend Engineer", "Other"],
  "Software Engineering": ["Software Engineer", "Full Stack Developer", "Backend Engineer", "Frontend Engineer", "DevOps Engineer", "Mobile Developer", "Cloud Architect", "Cybersecurity Analyst", "Product Manager", "Other"],
  "Biotechnology": ["Data Scientist", "Software Engineer", "Product Manager", "Other"],
  "Commerce": ["Product Manager", "Data Scientist", "Full Stack Developer", "Other"],
  "Business Administration": ["Product Manager", "Data Scientist", "Full Stack Developer", "Other"],
  "Statistics": ["Data Scientist", "ML Engineer", "AI Engineer", "Software Engineer", "Backend Engineer", "Other"],
  "Chemistry": ["Data Scientist", "Software Engineer", "Other"],
};

const FIELD_SKILLS_MAP: Record<string, string[]> = {
  "Computer Science": ["Python", "JavaScript", "Java", "C++", "C#", "TypeScript", "Git", "SQL", "Docker", "Linux", "HTML", "CSS", "React", "Node.js", "AWS"],
  "Information Technology": ["Python", "JavaScript", "SQL", "Linux", "Git", "Docker", "AWS", "Networking", "HTML", "CSS", "Node.js", "REST API", "PostgreSQL"],
  "Electronics": ["C++", "Python", "MATLAB", "Arduino", "Linux", "Git", "SQL", "Docker", "Embedded Systems"],
  "Electrical Engineering": ["C++", "Python", "MATLAB", "Linux", "Git", "SQL", "Docker"],
  "Mechanical Engineering": ["Python", "MATLAB", "AutoCAD", "SolidWorks", "C++", "Git", "SQL", "Excel"],
  "Civil Engineering": ["Python", "AutoCAD", "Excel", "MATLAB", "SQL", "Git"],
  "Mathematics": ["Python", "R", "MATLAB", "SQL", "NumPy", "Pandas", "Statistics", "Git", "LaTeX", "Scikit-learn"],
  "Physics": ["Python", "C++", "MATLAB", "NumPy", "Git", "LaTeX", "Linux", "SQL"],
  "Data Science": ["Python", "Pandas", "NumPy", "SQL", "Scikit-learn", "TensorFlow", "Tableau", "Power BI", "Git", "R", "Excel", "Statistics", "Docker", "AWS"],
  "Artificial Intelligence": ["Python", "TensorFlow", "PyTorch", "NumPy", "Pandas", "Scikit-learn", "OpenCV", "Git", "Docker", "Linux", "SQL", "AWS", "CUDA"],
  "Software Engineering": ["Python", "JavaScript", "TypeScript", "Java", "Git", "SQL", "Docker", "REST API", "Linux", "AWS", "React", "Node.js", "HTML", "CSS"],
  "Biotechnology": ["Python", "R", "SQL", "Excel", "Git", "Statistics", "Pandas", "NumPy"],
  "Commerce": ["Excel", "SQL", "Python", "Tableau", "Power BI", "Git", "HTML", "CSS", "JavaScript"],
  "Business Administration": ["Excel", "SQL", "Python", "Tableau", "Power BI", "Figma", "Jira", "Git", "HTML", "CSS"],
  "Statistics": ["Python", "R", "SQL", "NumPy", "Pandas", "Scikit-learn", "Excel", "Tableau", "Git", "Statistics"],
  "Chemistry": ["Python", "R", "Excel", "SQL", "Git", "NumPy", "Pandas"],
};
const COUNTRIES = ["India", "USA", "UK", "Germany", "Canada", "Australia", "Remote", "Other"];
const DREAM_JOB_SKILLS_MAP: Record<string, string[]> = {
  "AI Engineer": ["Python", "TensorFlow", "PyTorch", "NumPy", "Pandas", "Scikit-learn", "OpenCV", "Docker", "Git", "Linux", "SQL", "AWS", "REST API", "C++", "CUDA"],
  "Data Scientist": ["Python", "Pandas", "NumPy", "Scikit-learn", "TensorFlow", "SQL", "Tableau", "Power BI", "Excel", "R", "Git", "Docker", "AWS", "Statistics"],
  "ML Engineer": ["Python", "TensorFlow", "PyTorch", "Docker", "Kubernetes", "AWS", "Git", "SQL", "NumPy", "Pandas", "Scikit-learn", "REST API", "Linux", "MLflow"],
  "Software Engineer": ["Python", "JavaScript", "Java", "C++", "Git", "SQL", "Docker", "REST API", "Linux", "AWS", "Node.js", "React", "TypeScript", "PostgreSQL"],
  "Full Stack Developer": ["JavaScript", "TypeScript", "React", "Node.js", "HTML", "CSS", "SQL", "MongoDB", "Git", "Docker", "REST API", "GraphQL", "PostgreSQL", "AWS"],
  "Backend Engineer": ["Python", "Java", "Node.js", "SQL", "PostgreSQL", "MongoDB", "Docker", "Kubernetes", "REST API", "GraphQL", "Git", "Linux", "AWS", "Redis"],
  "Frontend Engineer": ["JavaScript", "TypeScript", "React", "HTML", "CSS", "Vue", "Angular", "Git", "REST API", "GraphQL", "Figma", "Node.js", "Tailwind CSS"],
  "DevOps Engineer": ["Docker", "Kubernetes", "AWS", "Linux", "Git", "Terraform", "Python", "Jenkins", "Ansible", "Azure", "GCP", "Bash", "Prometheus", "Grafana"],
  "Cybersecurity Analyst": ["Linux", "Python", "Networking", "Wireshark", "Nmap", "Metasploit", "SQL", "Bash", "Burp Suite", "OWASP", "Git", "AWS", "Kali Linux"],
  "Cloud Architect": ["AWS", "Azure", "GCP", "Docker", "Kubernetes", "Terraform", "Linux", "Python", "Networking", "Git", "REST API", "SQL", "Ansible", "CloudFormation"],
  "Mobile Developer": ["React Native", "Swift", "Kotlin", "JavaScript", "TypeScript", "Git", "REST API", "Firebase", "SQL", "Figma", "Flutter", "Dart", "Expo"],
  "Blockchain Developer": ["Solidity", "JavaScript", "TypeScript", "Python", "Web3.js", "Ethers.js", "Git", "Node.js", "React", "Docker", "REST API", "SQL", "Hardhat"],
  "Game Developer": ["C++", "C#", "Unity", "Unreal Engine", "Python", "Git", "OpenGL", "Blender", "JavaScript", "Math", "Physics", "Godot"],
  "Product Manager": ["SQL", "Excel", "Figma", "Python", "Tableau", "Jira", "Analytics", "HTML", "CSS", "Power BI", "Data Analysis"],
};

const CODING_LEVELS = ["Beginner", "Intermediate", "Advanced"];
const STUDY_TIMES = ["1 hour", "2 hours", "3-4 hours", "5+ hours"];
const BUDGETS = ["Only free resources", "Low budget", "Can buy courses"];
const DEVICES = ["Mobile only", "Laptop available"];
const INTERNET_QUALITY = ["Slow", "Average", "Fast"];
const ROADMAP_DURATIONS = ["3 months", "6 months", "9 months", "12 months", "18 months", "24 months"];
const LEARNING_STYLES = ["Video", "Reading", "Practice/projects"];

const DEGREE_SUGGESTIONS = [
  "B.E.", "BBA", "BCA", "B.Com", "B.Des", "B.Arch", "BA", "B.Pharm",
  "LLB", "MBBS", "BDS", "M.E.", "MBA", "M.Des", "M.Arch", "M.Pharm",
  "MS", "MA", "M.Com", "PGDM", "PGDCA", "Associate Degree", "Certificate",
];
const FIELD_SUGGESTIONS = [
  "Aerospace Engineering", "Agricultural Engineering", "Biomedical Engineering",
  "Chemical Engineering", "Communication Engineering", "Environmental Engineering",
  "Industrial Engineering", "Marine Engineering", "Petroleum Engineering",
  "Robotics", "Nanotechnology", "Cyber Forensics", "Digital Marketing",
  "Economics", "Psychology", "Design", "Architecture", "Journalism",
  "Media Studies", "Animation", "Film Studies", "Pharmacy", "Nursing",
  "Hotel Management", "Fashion Technology", "Fine Arts", "Law",
  "Political Science", "Sociology", "History", "Geography", "Statistics",
  "Bioinformatics", "Genetics", "Microbiology", "Zoology", "Botany",
];
const JOB_SUGGESTIONS = [
  "Solutions Architect", "Site Reliability Engineer", "QA Engineer",
  "Database Administrator", "Network Engineer", "Systems Administrator",
  "Technical Writer", "UX Designer", "UI Developer", "Scrum Master",
  "Business Analyst", "Data Analyst", "Data Engineer", "Research Scientist",
  "NLP Engineer", "Computer Vision Engineer", "Robotics Engineer",
  "IoT Developer", "Embedded Systems Engineer", "Security Engineer",
  "Penetration Tester", "Cloud Engineer", "Platform Engineer",
  "Engineering Manager", "CTO", "VP of Engineering", "Technical Lead",
  "Consultant", "Freelance Developer", "Startup Founder",
];
const COUNTRY_SUGGESTIONS = [
  "Japan", "South Korea", "Singapore", "France", "Netherlands", "Sweden",
  "Norway", "Denmark", "Switzerland", "Ireland", "New Zealand", "Israel",
  "UAE", "Saudi Arabia", "Qatar", "Finland", "Belgium", "Austria",
  "Spain", "Italy", "Portugal", "Poland", "Czech Republic", "Estonia",
  "China", "Taiwan", "Hong Kong", "Malaysia", "Thailand", "Vietnam",
  "Brazil", "Mexico", "Argentina", "Chile", "Colombia", "South Africa",
  "Nigeria", "Kenya", "Egypt", "Russia", "Turkey", "Indonesia",
];
const SKILL_SUGGESTIONS = [
  "Python", "JavaScript", "Java", "C++", "C#", "TypeScript", "Go", "Rust", "Ruby", "PHP", "Swift", "Kotlin",
  "HTML", "CSS", "React", "Angular", "Vue", "Node.js", "Django", "Flask", "Spring Boot",
  "SQL", "MongoDB", "PostgreSQL", "Redis", "Docker", "Kubernetes", "AWS", "Azure", "GCP",
  "Git", "Linux", "Excel", "Tableau", "Power BI", "TensorFlow", "PyTorch", "Pandas", "NumPy",
  "Figma", "Adobe XD", "Photoshop", "Illustrator", "Canva",
  "REST API", "GraphQL", "Firebase", "Supabase", "Terraform",
];

export default function FormScreen() {
  const insets = useSafeAreaInsets();
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  const [step, setStep] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const [fullName, setFullName] = useState("");
  const [age, setAge] = useState("");
  const [country, setCountry] = useState("");
  const [customCountryHome, setCustomCountryHome] = useState("");
  const [educationLevel, setEducationLevel] = useState("");
  const [currentDegree, setCurrentDegree] = useState("");
  const [customDegree, setCustomDegree] = useState("");
  const [fieldOfStudy, setFieldOfStudy] = useState("");
  const [customField, setCustomField] = useState("");
  const [currentYear, setCurrentYear] = useState("");

  const [dreamJobRole, setDreamJobRole] = useState("");
  const [customDreamJob, setCustomDreamJob] = useState("");
  const [preferredCountry, setPreferredCountry] = useState("");
  const [customCountry, setCustomCountry] = useState("");

  const [technicalSkills, setTechnicalSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [codingLevel, setCodingLevel] = useState("");
  const [certifications, setCertifications] = useState("");
  const [projectsBuilt, setProjectsBuilt] = useState("");
  const [githubProfile, setGithubProfile] = useState("");
  const [resumeFileName, setResumeFileName] = useState("");
  const [resumeText, setResumeText] = useState("");

  const [studyTime, setStudyTime] = useState("");
  const [budget, setBudget] = useState("");
  const [device, setDevice] = useState("");
  const [internet, setInternet] = useState("");

  const [roadmapDuration, setRoadmapDuration] = useState("");
  const [learningStyles, setLearningStyles] = useState<string[]>([]);

  const resolvedDegree = currentDegree === "Other" ? customDegree.trim() : currentDegree;
  const resolvedField = fieldOfStudy === "Other" ? customField.trim() : fieldOfStudy;
  const resolvedDreamJob = dreamJobRole === "Other" ? customDreamJob.trim() : dreamJobRole;
  const resolvedWorkCountry = preferredCountry === "Other" ? customCountry.trim() : preferredCountry;
  const resolvedHomeCountry = country === "Other" ? customCountryHome.trim() : country;

  const canProceed = useMemo(() => {
    switch (step) {
      case 0:
        return !!(fullName.trim() && age.trim() && (country && (country !== "Other" || customCountryHome.trim())) && educationLevel && (currentDegree && (currentDegree !== "Other" || customDegree.trim())) && (fieldOfStudy && (fieldOfStudy !== "Other" || customField.trim())) && currentYear);
      case 1:
        return !!(dreamJobRole && (dreamJobRole !== "Other" || customDreamJob.trim().length > 0) && preferredCountry && (preferredCountry !== "Other" || customCountry.trim().length > 0));
      case 2: return !!codingLevel;
      case 3: return !!(studyTime && budget && device && internet);
      case 4: return !!(roadmapDuration && learningStyles.length > 0);
      case 5: return true;
      default: return false;
    }
  }, [step, fullName, age, country, customCountryHome, educationLevel, currentDegree, customDegree, fieldOfStudy, customField, currentYear, dreamJobRole, customDreamJob, preferredCountry, customCountry, codingLevel, studyTime, budget, device, internet, roadmapDuration, learningStyles]);

  const toggleMultiSelect = useCallback((list: string[], setList: (v: string[]) => void, value: string) => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    if (list.includes(value)) {
      setList(list.filter(v => v !== value));
    } else {
      setList([...list, value]);
    }
  }, []);

  const addSkill = useCallback((skill: string) => {
    const trimmed = skill.trim();
    if (trimmed && !technicalSkills.includes(trimmed)) {
      setTechnicalSkills(prev => [...prev, trimmed]);
      if (Platform.OS !== "web") Haptics.selectionAsync();
    }
    setSkillInput("");
  }, [technicalSkills]);

  const removeSkill = useCallback((skill: string) => {
    setTechnicalSkills(prev => prev.filter(s => s !== skill));
    if (Platform.OS !== "web") Haptics.selectionAsync();
  }, []);

  const handlePickResume = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "text/plain", "application/msword",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
      });
      if (!result.canceled && result.assets?.[0]) {
        setResumeFileName(result.assets[0].name);
        setResumeText(`Resume uploaded: ${result.assets[0].name} (file type: ${result.assets[0].mimeType})`);
        if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch (error) {
      console.error("Error picking document:", error);
    }
  };

  const handleNext = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (step < STEPS.length - 1) {
      setStep(step + 1);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (step > 0) {
      setStep(step - 1);
    } else {
      router.back();
    }
  };

  const handleSubmit = async () => {
    setIsAnalyzing(true);
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const baseUrl = getApiUrl();
      const body = {
        fullName: fullName || "Not provided",
        age: age || "Not provided",
        country: resolvedHomeCountry || "Not provided",
        educationLevel,
        currentDegree: resolvedDegree || "Not provided",
        fieldOfStudy: resolvedField || "Not provided",
        currentYear: currentYear || "Not provided",
        dreamJobRole: resolvedDreamJob,
        preferredCountry: resolvedWorkCountry || "Any",
        technicalSkills: technicalSkills.join(", ") || "None listed",
        codingLevel,
        certifications: certifications || "None",
        projectsBuilt: projectsBuilt || "None",
        githubProfile: githubProfile || "Not provided",
        resumeText: resumeText || "",
        studyTime,
        budget,
        device,
        internet: internet || "Not specified",
        roadmapDuration,
        learningStyles: learningStyles.join(", ") || "Not specified",
      };

      const response = await fetch(`${baseUrl}api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "text/event-stream" },
        body: JSON.stringify(body),
      });

      if (!response.ok) throw new Error("Analysis failed");
      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let fullContent = "";
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6);
          if (data === "[DONE]") continue;
          try {
            const parsed = JSON.parse(data);
            if (parsed.error) throw new Error(parsed.error);
            if (parsed.content) fullContent += parsed.content;
          } catch (e: any) {
            if (e?.message) throw e;
          }
        }
      }

      const roadmapText = fullContent.trim();

      const savedAnalyses = await AsyncStorage.getItem("career_analyses");
      const analyses = savedAnalyses ? JSON.parse(savedAnalyses) : [];
      const newEntry = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        date: new Date().toISOString(),
        name: fullName || "Anonymous",
        dreamJob: resolvedDreamJob,
        result: roadmapText,
      };
      analyses.unshift(newEntry);
      await AsyncStorage.setItem("career_analyses", JSON.stringify(analyses));

      router.replace({ pathname: "/results", params: { analysisId: newEntry.id } });
    } catch (error) {
      console.error("Analysis error:", error);
      Alert.alert("Analysis Failed", "Something went wrong. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (isAnalyzing) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <View style={styles.loadingContent}>
          <View style={styles.loadingIcon}>
            <ActivityIndicator size="large" color={Colors.accent} />
          </View>
          <Text style={styles.loadingTitle}>Analyzing your profile...</Text>
          <Text style={styles.loadingSubtitle}>
            Building your personalized roadmap.{"\n"}This may take 1-2 minutes.
          </Text>
        </View>
      </View>
    );
  }

  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 8 }]}>
        <Pressable onPress={handleBack} style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.7 : 1 }]}>
          <Ionicons name="chevron-back" size={24} color={Colors.text} />
        </Pressable>
        <View style={styles.progressContainer}>
          <View style={styles.progressBarBg}>
            <Animated.View style={[styles.progressBarFill, { width: `${progress}%` as any }]} />
          </View>
          <Text style={styles.progressText}>Step {step + 1} of {STEPS.length}</Text>
        </View>
        <View style={{ width: 44 }} />
      </View>

      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 120 + insets.bottom + webBottomInset }]}
        bottomOffset={60}
      >
        <Text style={styles.stepTitle}>{STEPS[step].title}</Text>

        {step === 0 && (
          <View style={styles.fieldGroup}>
            <InputField label="Full Name" placeholder="Enter your full name" value={fullName} onChangeText={setFullName} icon="person-outline" required />
            <InputField label="Age" placeholder="e.g., 20" value={age} onChangeText={(t) => setAge(t.replace(/[^0-9]/g, ""))} icon="calendar-outline" keyboardType="numeric" required />

            <Text style={styles.label}>Country <Text style={styles.requiredStar}>*</Text></Text>
            <ChipSelector options={COUNTRIES} selected={country} onSelect={(v) => { setCountry(v); if (v !== "Other") setCustomCountryHome(""); }} />
            {country === "Other" && (
              <AutocompleteField placeholder="Enter your country" value={customCountryHome} onChangeText={setCustomCountryHome} icon="globe-outline" suggestions={COUNTRY_SUGGESTIONS} />
            )}

            <Text style={styles.label}>Current Education Level <Text style={styles.requiredStar}>*</Text></Text>
            <ChipSelector options={EDUCATION_LEVELS} selected={educationLevel} onSelect={(v) => { setEducationLevel(v); setCurrentDegree(""); setCustomDegree(""); setFieldOfStudy(""); setCustomField(""); }} />

            <Text style={styles.label}>Degree / Stream <Text style={styles.requiredStar}>*</Text></Text>
            <ChipSelector options={educationLevel ? (EDUCATION_DEGREES_MAP[educationLevel] || DEGREES) : DEGREES} selected={currentDegree} onSelect={(v) => { setCurrentDegree(v); if (v !== "Other") setCustomDegree(""); setFieldOfStudy(""); setCustomField(""); }} />
            {currentDegree === "Other" && (
              <AutocompleteField placeholder="Enter your degree (e.g., BBA, BE)" value={customDegree} onChangeText={setCustomDegree} icon="school-outline" suggestions={DEGREE_SUGGESTIONS} />
            )}

            <Text style={styles.label}>Field of Study / Branch <Text style={styles.requiredStar}>*</Text></Text>
            <ChipSelector options={currentDegree && currentDegree !== "Other" ? (DEGREE_FIELDS_MAP[currentDegree] || FIELDS_OF_STUDY) : FIELDS_OF_STUDY} selected={fieldOfStudy} onSelect={(v) => { setFieldOfStudy(v); if (v !== "Other") setCustomField(""); setDreamJobRole(""); setCustomDreamJob(""); }} />
            {fieldOfStudy === "Other" && (
              <AutocompleteField placeholder="Enter your field of study" value={customField} onChangeText={setCustomField} icon="book-outline" suggestions={FIELD_SUGGESTIONS} />
            )}

            <Text style={styles.label}>Current Year <Text style={styles.requiredStar}>*</Text></Text>
            <ChipSelector options={CURRENT_YEARS} selected={currentYear} onSelect={setCurrentYear} />
          </View>
        )}

        {step === 1 && (
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Dream Job / Target Role <Text style={styles.requiredStar}>*</Text></Text>
            <ChipSelector options={fieldOfStudy && fieldOfStudy !== "Other" ? (FIELD_DREAM_JOBS_MAP[fieldOfStudy] || DREAM_JOBS) : DREAM_JOBS} selected={dreamJobRole} onSelect={(v) => { setDreamJobRole(v); if (v !== "Other") setCustomDreamJob(""); }} />
            {dreamJobRole === "Other" && (
              <AutocompleteField placeholder="Enter your dream job role" value={customDreamJob} onChangeText={setCustomDreamJob} icon="briefcase-outline" suggestions={JOB_SUGGESTIONS} />
            )}

            <Text style={styles.label}>Preferred Work Country <Text style={styles.requiredStar}>*</Text></Text>
            <ChipSelector options={COUNTRIES} selected={preferredCountry} onSelect={(v) => { setPreferredCountry(v); if (v !== "Other") setCustomCountry(""); }} />
            {preferredCountry === "Other" && (
              <AutocompleteField placeholder="Enter preferred work country" value={customCountry} onChangeText={setCustomCountry} icon="globe-outline" suggestions={COUNTRY_SUGGESTIONS} />
            )}

          </View>
        )}

        {step === 2 && (
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Technical Skills</Text>
            <View style={tagStyles.tagContainer}>
              {technicalSkills.map((skill) => (
                <View key={skill} style={tagStyles.tag}>
                  <Text style={tagStyles.tagText}>{skill}</Text>
                  <Pressable onPress={() => removeSkill(skill)} hitSlop={6}>
                    <Ionicons name="close" size={14} color={Colors.accent} />
                  </Pressable>
                </View>
              ))}
            </View>
            <AutocompleteField
              placeholder="Type a skill and tap to add (e.g., Python)"
              value={skillInput}
              onChangeText={setSkillInput}
              icon="code-outline"
              suggestions={(dreamJobRole && dreamJobRole !== "Other" ? (DREAM_JOB_SKILLS_MAP[dreamJobRole] || SKILL_SUGGESTIONS) : fieldOfStudy && fieldOfStudy !== "Other" ? (FIELD_SKILLS_MAP[fieldOfStudy] || SKILL_SUGGESTIONS) : SKILL_SUGGESTIONS).filter(s => !technicalSkills.includes(s))}
              onSelectSuggestion={addSkill}
              onSubmit={() => addSkill(skillInput)}
            />
            <Text style={[styles.label, { fontSize: 13, color: Colors.textLight, marginTop: 4, marginBottom: 2 }]}>Tap to add skills quickly</Text>
            <View style={chipStyles.container}>
              {(dreamJobRole && dreamJobRole !== "Other" ? (DREAM_JOB_SKILLS_MAP[dreamJobRole] || SKILL_SUGGESTIONS) : fieldOfStudy && fieldOfStudy !== "Other" ? (FIELD_SKILLS_MAP[fieldOfStudy] || SKILL_SUGGESTIONS) : SKILL_SUGGESTIONS).filter(s => !technicalSkills.includes(s)).slice(0, 12).map((skill) => (
                <Pressable
                  key={skill}
                  onPress={() => addSkill(skill)}
                  style={[chipStyles.chip, { borderColor: Colors.accent + "40", borderStyle: "dashed" as const }]}
                >
                  <Text style={[chipStyles.chipText, { color: Colors.accent }]}>+ {skill}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.label}>Skill Level <Text style={styles.requiredStar}>*</Text></Text>
            <ChipSelector options={CODING_LEVELS} selected={codingLevel} onSelect={setCodingLevel} />

            <InputField label="Certifications (Optional)" placeholder="e.g., AWS Certified, Google Data Analytics" value={certifications} onChangeText={setCertifications} icon="ribbon-outline" />

            <View>
              <Text style={styles.label}>Projects Built (Optional)</Text>
              <View style={inputStyles.inputWrap}>
                <TextInput
                  style={[inputStyles.input, { height: 100, textAlignVertical: "top" as const, paddingTop: 14 }]}
                  placeholder="Describe projects you've built..."
                  placeholderTextColor={Colors.textLight}
                  value={projectsBuilt}
                  onChangeText={setProjectsBuilt}
                  multiline
                />
              </View>
            </View>

            <InputField label="GitHub Profile (Optional)" placeholder="https://github.com/username" value={githubProfile} onChangeText={setGithubProfile} icon="logo-github" autoCapitalize="none" />

            <Text style={styles.label}>Resume (Optional)</Text>
            <Pressable onPress={handlePickResume} style={({ pressed }) => [styles.uploadBtn, { opacity: pressed ? 0.8 : 1 }]}>
              <Feather name="upload" size={20} color={Colors.accent} />
              <Text style={styles.uploadText}>{resumeFileName || "Upload Resume (PDF, DOC, TXT)"}</Text>
            </Pressable>
          </View>
        )}

        {step === 3 && (
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Study Time Per Day <Text style={styles.requiredStar}>*</Text></Text>
            <ChipSelector options={STUDY_TIMES} selected={studyTime} onSelect={setStudyTime} />

            <Text style={styles.label}>Budget for Learning <Text style={styles.requiredStar}>*</Text></Text>
            <ChipSelector options={BUDGETS} selected={budget} onSelect={setBudget} />

            <Text style={styles.label}>Device Availability <Text style={styles.requiredStar}>*</Text></Text>
            <ChipSelector options={DEVICES} selected={device} onSelect={setDevice} />

            <Text style={styles.label}>Internet Quality <Text style={styles.requiredStar}>*</Text></Text>
            <ChipSelector options={INTERNET_QUALITY} selected={internet} onSelect={setInternet} />
          </View>
        )}

        {step === 4 && (
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>How many months do you need to learn the skills? <Text style={styles.requiredStar}>*</Text></Text>
            <ChipSelector options={ROADMAP_DURATIONS} selected={roadmapDuration} onSelect={setRoadmapDuration} />

            <Text style={styles.label}>Preferred Learning Style (select multiple) <Text style={styles.requiredStar}>*</Text></Text>
            <MultiChipSelector options={LEARNING_STYLES} selected={learningStyles} onToggle={(v) => toggleMultiSelect(learningStyles, setLearningStyles, v)} />

          </View>
        )}

        {step === 5 && (
          <View style={styles.fieldGroup}>
            <ReviewCard title="Basic Information" items={[
              { label: "Name", value: fullName || "Not provided" },
              { label: "Age", value: age || "Not provided" },
              { label: "Country", value: resolvedHomeCountry || "Not selected" },
              { label: "Education", value: educationLevel || "Not selected" },
              { label: "Degree", value: resolvedDegree || "Not selected" },
              { label: "Field", value: resolvedField || "Not selected" },
              { label: "Year", value: currentYear || "Not selected" },
            ]} onEdit={() => setStep(0)} />

            <ReviewCard title="Career Direction" items={[
              { label: "Dream Job", value: resolvedDreamJob || "Not selected" },
              { label: "Work Country", value: resolvedWorkCountry || "Not selected" },
            ]} onEdit={() => setStep(1)} />

            <ReviewCard title="Skills & Experience" items={[
              { label: "Skills", value: technicalSkills.join(", ") || "None" },
              { label: "Level", value: codingLevel || "Not selected" },
              { label: "Certs", value: certifications || "None" },
              { label: "Projects", value: projectsBuilt || "None" },
              { label: "GitHub", value: githubProfile || "Not provided" },
              { label: "Resume", value: resumeFileName || "Not uploaded" },
            ]} onEdit={() => setStep(2)} />

            <ReviewCard title="Learning Capacity" items={[
              { label: "Study Time", value: studyTime || "Not selected" },
              { label: "Budget", value: budget || "Not selected" },
              { label: "Device", value: device || "Not selected" },
              { label: "Internet", value: internet || "Not specified" },
            ]} onEdit={() => setStep(3)} />

            <ReviewCard title="Roadmap Duration" items={[
              { label: "Duration", value: roadmapDuration || "Not selected" },
              { label: "Learning Style", value: learningStyles.join(", ") || "Not selected" },
            ]} onEdit={() => setStep(4)} />
          </View>
        )}
      </KeyboardAwareScrollViewCompat>

      <View style={[styles.footer, { paddingBottom: insets.bottom + webBottomInset + 16 }]}>
        <Pressable
          onPress={handleNext}
          disabled={!canProceed}
          style={({ pressed }) => [
            styles.nextButton,
            !canProceed && styles.nextButtonDisabled,
            { transform: [{ scale: pressed && canProceed ? 0.97 : 1 }] },
          ]}
        >
          <Text style={[styles.nextButtonText, !canProceed && styles.nextButtonTextDisabled]}>
            {step === STEPS.length - 1 ? "Generate My AI Career Roadmap" : "Continue"}
          </Text>
          <Ionicons
            name={step === STEPS.length - 1 ? "sparkles" : "arrow-forward"}
            size={20}
            color={canProceed ? Colors.primary : Colors.textLight}
          />
        </Pressable>
      </View>
    </View>
  );
}

function ReviewCard({ title, items, onEdit }: { title: string; items: { label: string; value: string }[]; onEdit: () => void }) {
  return (
    <View style={reviewStyles.card}>
      <View style={reviewStyles.cardHeader}>
        <Text style={reviewStyles.cardTitle}>{title}</Text>
        <Pressable onPress={onEdit} style={({ pressed }) => [reviewStyles.editBtn, { opacity: pressed ? 0.7 : 1 }]}>
          <Feather name="edit-2" size={14} color={Colors.accent} />
          <Text style={reviewStyles.editText}>Edit</Text>
        </Pressable>
      </View>
      {items.map((item, idx) => (
        <View key={idx} style={reviewStyles.row}>
          <Text style={reviewStyles.rowLabel}>{item.label}</Text>
          <Text style={reviewStyles.rowValue} numberOfLines={2}>{item.value}</Text>
        </View>
      ))}
    </View>
  );
}

function InputField({
  label, placeholder, value, onChangeText, icon, autoCapitalize, keyboardType, required,
}: {
  label: string; placeholder: string; value: string; onChangeText: (t: string) => void;
  icon: string; autoCapitalize?: "none" | "sentences" | "words" | "characters"; keyboardType?: "default" | "numeric"; required?: boolean;
}) {
  return (
    <View style={inputStyles.container}>
      {label ? <Text style={styles.label}>{label}{required ? <Text style={styles.requiredStar}> *</Text> : null}</Text> : null}
      <View style={inputStyles.inputWrap}>
        <Ionicons name={icon as any} size={20} color={Colors.textLight} style={inputStyles.icon} />
        <TextInput
          style={inputStyles.input}
          placeholder={placeholder}
          placeholderTextColor={Colors.textLight}
          value={value}
          onChangeText={onChangeText}
          autoCapitalize={autoCapitalize}
          keyboardType={keyboardType}
        />
      </View>
    </View>
  );
}

function AutocompleteField({
  placeholder, value, onChangeText, icon, suggestions, onSelectSuggestion, onSubmit,
}: {
  placeholder: string; value: string; onChangeText: (t: string) => void;
  icon: string; suggestions: string[]; onSelectSuggestion?: (v: string) => void; onSubmit?: () => void;
}) {
  const [isFocused, setIsFocused] = useState(false);

  const filtered = useMemo(() => {
    if (!value.trim()) return [];
    const query = value.toLowerCase();
    return suggestions.filter((s) => s.toLowerCase().includes(query)).slice(0, 5);
  }, [value, suggestions]);

  const showSuggestions = isFocused && value.trim().length > 0 && filtered.length > 0;

  return (
    <View style={acStyles.wrapper}>
      <View style={[inputStyles.inputWrap, isFocused && acStyles.inputFocused]}>
        <Ionicons name={icon as any} size={20} color={isFocused ? Colors.accent : Colors.textLight} style={inputStyles.icon} />
        <TextInput
          style={inputStyles.input}
          placeholder={placeholder}
          placeholderTextColor={Colors.textLight}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setTimeout(() => setIsFocused(false), 350)}
          onSubmitEditing={onSubmit}
          returnKeyType={onSubmit ? "done" : "default"}
        />
        {value.trim().length > 0 && (
          <Pressable onPress={() => onChangeText("")} hitSlop={8} style={acStyles.clearBtn}>
            <Ionicons name="close-circle" size={18} color={Colors.textLight} />
          </Pressable>
        )}
      </View>
      {showSuggestions && (
        <View style={acStyles.suggestionsContainer}>
          {filtered.map((item, idx) => (
            <Pressable
              key={item}
              onPress={() => {
                if (onSelectSuggestion) {
                  onSelectSuggestion(item);
                } else {
                  onChangeText(item);
                }
                setIsFocused(false);
                if (Platform.OS !== "web") Haptics.selectionAsync();
              }}
              style={({ pressed }) => [
                acStyles.suggestionItem,
                pressed && acStyles.suggestionPressed,
                idx < filtered.length - 1 && acStyles.suggestionBorder,
              ]}
            >
              <Ionicons name="arrow-forward-circle-outline" size={16} color={Colors.accent} />
              <Text style={acStyles.suggestionText}>{item}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

function ChipSelector({ options, selected, onSelect }: { options: string[]; selected: string; onSelect: (v: string) => void }) {
  return (
    <View style={chipStyles.container}>
      {options.map((opt) => (
        <Pressable
          key={opt}
          onPress={() => { onSelect(opt); if (Platform.OS !== "web") Haptics.selectionAsync(); }}
          style={[chipStyles.chip, selected === opt && chipStyles.chipSelected]}
        >
          <Text style={[chipStyles.chipText, selected === opt && chipStyles.chipTextSelected]}>{opt}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function MultiChipSelector({ options, selected, onToggle }: { options: string[]; selected: string[]; onToggle: (v: string) => void }) {
  return (
    <View style={chipStyles.container}>
      {options.map((opt) => (
        <Pressable
          key={opt}
          onPress={() => onToggle(opt)}
          style={[chipStyles.chip, selected.includes(opt) && chipStyles.chipSelected]}
        >
          <Text style={[chipStyles.chipText, selected.includes(opt) && chipStyles.chipTextSelected]}>{opt}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingBottom: 12, backgroundColor: Colors.white,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
  },
  backBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  progressContainer: { flex: 1, marginHorizontal: 12, gap: 6 },
  progressBarBg: { height: 6, borderRadius: 3, backgroundColor: Colors.surfaceDark, overflow: "hidden" as const },
  progressBarFill: { height: 6, borderRadius: 3, backgroundColor: Colors.accent },
  progressText: { fontSize: 12, fontFamily: "Inter_500Medium", color: Colors.textLight, textAlign: "center" as const },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 24 },
  stepTitle: { fontSize: 24, fontFamily: "Inter_700Bold", color: Colors.text, marginBottom: 20 },
  fieldGroup: { gap: 20 },
  label: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: Colors.textSecondary, marginBottom: 8 },
  requiredStar: { color: "#E74C3C", fontSize: 14, fontFamily: "Inter_700Bold" },
  uploadBtn: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 16,
    backgroundColor: Colors.white, borderRadius: 12, borderWidth: 1,
    borderColor: Colors.border, borderStyle: "dashed" as const,
  },
  uploadText: { fontSize: 14, fontFamily: "Inter_500Medium", color: Colors.textSecondary, flex: 1 },
  footer: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    paddingHorizontal: 20, paddingTop: 12, backgroundColor: Colors.white,
    borderTopWidth: 1, borderTopColor: Colors.borderLight,
  },
  nextButton: {
    backgroundColor: Colors.accent, height: 56, borderRadius: 16,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
  },
  nextButtonDisabled: { backgroundColor: Colors.surfaceDark },
  nextButtonText: { fontSize: 16, fontFamily: "Inter_700Bold", color: Colors.primary },
  nextButtonTextDisabled: { color: Colors.textLight },
  loadingContainer: { alignItems: "center", justifyContent: "center", backgroundColor: Colors.primary },
  loadingContent: { alignItems: "center", paddingHorizontal: 40 },
  loadingIcon: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: "rgba(0, 212, 170, 0.15)",
    alignItems: "center", justifyContent: "center", marginBottom: 24,
  },
  loadingTitle: { fontSize: 24, fontFamily: "Inter_700Bold", color: Colors.white, marginBottom: 12 },
  loadingSubtitle: { fontSize: 15, fontFamily: "Inter_400Regular", color: "rgba(255,255,255,0.7)", textAlign: "center", lineHeight: 22 },
});

const inputStyles = StyleSheet.create({
  container: { gap: 0 },
  inputWrap: {
    flexDirection: "row", alignItems: "center", backgroundColor: Colors.white,
    borderRadius: 12, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 14,
  },
  icon: { marginRight: 10 },
  input: { flex: 1, height: 50, fontSize: 15, fontFamily: "Inter_400Regular", color: Colors.text },
});

const acStyles = StyleSheet.create({
  wrapper: { zIndex: 10 },
  inputFocused: { borderColor: Colors.accent },
  clearBtn: { padding: 4 },
  suggestionsContainer: {
    backgroundColor: Colors.white, borderRadius: 12, borderWidth: 1,
    borderColor: Colors.border, marginTop: 6, overflow: "hidden" as const,
  },
  suggestionItem: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 12 },
  suggestionPressed: { backgroundColor: "rgba(0, 212, 170, 0.08)" },
  suggestionBorder: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  suggestionText: { fontSize: 14, fontFamily: "Inter_500Medium", color: Colors.text, flex: 1 },
});

const chipStyles = StyleSheet.create({
  container: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20,
    backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border,
  },
  chipSelected: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.textSecondary },
  chipTextSelected: { color: Colors.primary, fontFamily: "Inter_600SemiBold" },
});

const tagStyles = StyleSheet.create({
  tagContainer: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tag: {
    flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 16, backgroundColor: "rgba(0, 212, 170, 0.1)", borderWidth: 1, borderColor: "rgba(0, 212, 170, 0.3)",
  },
  tagText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: Colors.accent },
});

const reviewStyles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white, borderRadius: 16, padding: 18, gap: 10,
  },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  cardTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: Colors.text },
  editBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 4, paddingHorizontal: 8 },
  editText: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: Colors.accent },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  rowLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.textLight, width: 80 },
  rowValue: { fontSize: 13, fontFamily: "Inter_500Medium", color: Colors.text, flex: 1, textAlign: "right" as const },
});

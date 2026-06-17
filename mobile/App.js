import "react-native-url-polyfill/auto";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActionSheetIOS,
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as IntentLauncher from "expo-intent-launcher";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { createClient } from "@supabase/supabase-js";

const palette = {
  brand: "#0D2B52",
  brand2: "#1E3A5F",
  accent: "#F5A623",
  bg: "#F5F6FA",
  surface: "#FFFFFF",
  border: "#E8ECF0",
  text: "#0D1B2A",
  muted: "#5A6677",
  soft: "#9AA3AE",
  open: "#1A7A3C",
  openBg: "#E8F8EE",
  closed: "#C0392B",
  warningBg: "#FFF6E2"
};

const statuses = {
  pending_review: { label: "Pending", tone: "warning", merchantStatus: "pending" },
  changes_requested: { label: "Changes", tone: "info", merchantStatus: "pending" },
  approved: { label: "Approved", tone: "open", merchantStatus: "approved" },
  rejected: { label: "Rejected", tone: "closed", merchantStatus: "rejected" },
  suspended: { label: "Suspended", tone: "closed", merchantStatus: "suspended" }
};

const adminRoles = {
  super_admin: { label: "Super admin", actions: ["approve", "reject", "request_changes", "suspend", "reactivate"] },
  review_admin: { label: "Review admin", actions: ["approve", "reject", "request_changes"] }
};

function flagEmoji(iso) {
  return iso
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}

const countryCodes = [
  { code: "+60", label: "MY", name: "Malaysia" },
  { code: "+65", label: "SG", name: "Singapore" },
  { code: "+673", label: "BN", name: "Brunei" },
  { code: "+62", label: "ID", name: "Indonesia" },
  { code: "+63", label: "PH", name: "Philippines" },
  { code: "+66", label: "TH", name: "Thailand" },
  { code: "+84", label: "VN", name: "Vietnam" },
  { code: "+852", label: "HK", name: "Hong Kong" },
  { code: "+886", label: "TW", name: "Taiwan" },
  { code: "+86", label: "CN", name: "China" },
  { code: "+91", label: "IN", name: "India" },
  { code: "+44", label: "GB", name: "United Kingdom" },
  { code: "+1", label: "US", name: "United States" },
  { code: "+61", label: "AU", name: "Australia" }
];

const phoneNumberHints = {
  MY: "12 345 6789",
  SG: "8123 4567",
  BN: "712 3456",
  ID: "812 3456 7890",
  PH: "917 123 4567",
  TH: "81 234 5678",
  VN: "912 345 678",
  HK: "5123 4567",
  TW: "912 345 678",
  CN: "131 2345 6789",
  IN: "98765 43210",
  GB: "7400 123456",
  US: "202 555 0123",
  AU: "412 345 678"
};

function phoneNumberHint(country) {
  return phoneNumberHints[country.label] || "Local phone number";
}

function getCategoryIcon(category = "") {
  const normalized = category.toLowerCase();
  if (/(food|drink|cafe|coffee|restaurant|kopitiam|bakery)/.test(normalized)) return "restaurant-outline";
  if (/(grocery|groceries|mart|market|supermarket|basket)/.test(normalized)) return "cart-outline";
  if (/(gadget|phone|mobile|electronic|computer|tech)/.test(normalized)) return "phone-portrait-outline";
  if (/(fashion|clothing|shirt|shoe|beauty|salon)/.test(normalized)) return "shirt-outline";
  if (/(outdoor|gear|sport|travel|tour|activity)/.test(normalized)) return "compass-outline";
  if (/(health|medical|pharmacy|clinic)/.test(normalized)) return "medical-outline";
  if (/(service|repair|auto|workshop)/.test(normalized)) return "construct-outline";
  if (/(retail|shop|store)/.test(normalized)) return "bag-outline";
  return "storefront-outline";
}

function formatStoreLabels(labels) {
  return Array.isArray(labels) && labels.length ? labels.join(", ") : "None";
}

const demoApplications = [
  {
    id: "application-001",
    applicationCode: "RB-APP-260528-001",
    storeId: "",
    storeName: "Harbour Kopitiam",
    ownerName: "Daniel Chong",
    phone: "+60168334567",
    category: "Food & Drinks",
    location: "Sandakan Harbour Square",
    status: "pending_review",
    storeType: "Physical store",
    storeLabels: ["Halal", "Dine-in"],
    businessProof: "SSM registration and storefront photo uploaded",
    photos: ["Front counter", "Menu board", "Dining area"],
    submittedAt: "2026-05-28T14:45:00+08:00",
    notification: "Not sent",
    history: [{ adminId: "system", action: "submitted", at: "2026-05-28T14:45:00+08:00", previousStatus: "", newStatus: "pending_review", notes: "Merchant application received." }]
  },
  {
    id: "application-002",
    applicationCode: "RB-APP-260527-001",
    storeId: "",
    storeName: "Batu Sapi Gadget",
    ownerName: "Mohd Firdaus",
    phone: "+60167749221",
    category: "Retail",
    location: "Batu Sapi Road",
    status: "changes_requested",
    storeType: "Physical and online",
    storeLabels: ["Electronics", "Repair"],
    businessProof: "Business proof needs clearer image",
    photos: ["Display shelf", "Counter"],
    submittedAt: "2026-05-27T10:12:00+08:00",
    notification: "Changes requested via SMS/Whatsapp",
    history: [{ adminId: "chiaeng", action: "request_changes", at: "2026-05-29T10:12:00+08:00", previousStatus: "pending_review", newStatus: "changes_requested", notes: "Upload clearer business proof photo." }]
  },
  {
    id: "application-003",
    applicationCode: "RB-APP-260524-001",
    storeId: "RB-SDK-260524-001",
    storeName: "Borneo Basket Mart",
    ownerName: "Alicia Wong",
    phone: "+60128751234",
    category: "Groceries",
    location: "Bandar Sandakan",
    status: "approved",
    storeType: "Physical store",
    storeLabels: ["Groceries", "Household"],
    businessProof: "Basic KYC verified",
    photos: ["Storefront", "Product aisle"],
    submittedAt: "2026-05-24T09:00:00+08:00",
    notification: "Approval sent with store ID",
    history: [{ adminId: "chiaeng", action: "approve", at: "2026-05-25T16:05:00+08:00", previousStatus: "pending_review", newStatus: "approved", notes: "Basic KYC verified." }]
  },
  {
    id: "application-004",
    applicationCode: "RB-APP-260518-001",
    storeId: "RB-SDK-260518-001",
    storeName: "Kinabatangan Gear",
    ownerName: "Nur Afiqah",
    phone: "+60197445678",
    category: "Outdoor",
    location: "Mile 4, Sandakan",
    status: "suspended",
    storeType: "Physical store",
    storeLabels: ["Outdoor", "Rental"],
    businessProof: "Business permit photo uploaded",
    photos: ["Shop exterior", "Rental counter"],
    submittedAt: "2026-05-18T13:00:00+08:00",
    notification: "Suspension sent",
    history: [{ adminId: "chiaeng", action: "suspend", at: "2026-05-30T18:22:00+08:00", previousStatus: "approved", newStatus: "suspended", notes: "Temporarily suspended during support review." }]
  }
];

const SESSION_STORAGE_KEY = "rewardsbah.admin.session";
const SESSION_NAME_STORAGE_KEY = "rewardsbah.admin.name";
const SUPABASE_AUTH_STORAGE_KEY = "rewardsbah.admin.supabase.auth";
const DEMO_ADMIN_OTP = "123456";
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: false,
        persistSession: true,
        storage: AsyncStorage,
        storageKey: SUPABASE_AUTH_STORAGE_KEY
      }
    })
  : null;

export default function App() {
  return (
    <SafeAreaProvider>
      <RewardsBahAdminApp />
    </SafeAreaProvider>
  );
}

function RewardsBahAdminApp() {
  const insets = useSafeAreaInsets();
  const topInset = Platform.OS === "android" ? Math.max(insets.top, StatusBar.currentHeight || 0) : 12;
  const bottomInset = Platform.OS === "android" ? Math.max(insets.bottom, 16) : insets.bottom;
  const [authStep, setAuthStep] = useState("login");
  const [activePage, setActivePage] = useState("merchant_approvals");
  const [selectedCountryCode, setSelectedCountryCode] = useState("+60");
  const [selectedCountryIso, setSelectedCountryIso] = useState("MY");
  const [adminPhone, setAdminPhone] = useState("");
  const [adminName, setAdminName] = useState("");
  const [otpAdminName, setOtpAdminName] = useState("");
  const [otpAdminRole, setOtpAdminRole] = useState("");
  const [otpTarget, setOtpTarget] = useState("");
  const [otp, setOtp] = useState("");
  const [role, setRole] = useState("super_admin");
  const [loginMessage, setLoginMessage] = useState("");
  const [applications, setApplications] = useState(demoApplications);
  const [selectedId, setSelectedId] = useState(demoApplications[0].id);
  const [filter, setFilter] = useState("pending_review");
  const [search, setSearch] = useState("");
  const [modalAction, setModalAction] = useState("");
  const [note, setNote] = useState("");
  const [adminUsers, setAdminUsers] = useState([]);
  const [selectedAdminId, setSelectedAdminId] = useState("");
  const [adminManagementTab, setAdminManagementTab] = useState("add");
  const [adminFormMode, setAdminFormMode] = useState("add");
  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPhone, setNewAdminPhone] = useState("");
  const [newAdminRole, setNewAdminRole] = useState("review_admin");
  const [newAdminCountryCode, setNewAdminCountryCode] = useState("+60");
  const [newAdminCountryIso, setNewAdminCountryIso] = useState("MY");
  const [addAdminMessage, setAddAdminMessage] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [dataMessage, setDataMessage] = useState("");

  useEffect(() => {
    restoreAdminSession();
  }, []);

  const isSignedIn = authStep === "dashboard";
  useEffect(() => {
    if (isSignedIn) loadMerchantApplications();
  }, [isSignedIn]);

  const screenTitle = isSignedIn ? (activePage === "admin_management" ? "Admin Management" : "Merchant Approvals") : authStep === "otp" ? "OTP Verification" : "Admin Login";
  const filteredApplications = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return applications
      .filter((item) => {
        const matchesFilter = filter === "all" || item.status === filter;
        const matchesSearch = `${item.storeName} ${item.applicationCode} ${item.id} ${item.storeId} ${item.category}`.toLowerCase().includes(normalized);
        return matchesFilter && matchesSearch;
      })
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
  }, [applications, filter, search]);
  const selected = filteredApplications.find((item) => item.id === selectedId) || filteredApplications[0] || null;
  const summary = useMemo(() => Object.keys(statuses).reduce((acc, key) => ({ ...acc, [key]: applications.filter((item) => item.status === key).length }), {}), [applications]);

  async function restoreAdminSession() {
    try {
      if (supabase) {
        const { data: sessionData, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (sessionData.session) {
          const roleResult = await fetchCurrentAdminRole();
          if (roleResult.ok) {
            setRole(roleResult.role);
            setAdminName(roleResult.name || "Admin");
            setAuthStep("dashboard");
            return;
          }
        }
      }
    } catch (error) {
      await clearAdminSession();
      setLoginMessage("Your admin session expired. Please sign in again.");
    }

    const storedRole = await AsyncStorage.getItem(SESSION_STORAGE_KEY);
    const storedName = await AsyncStorage.getItem(SESSION_NAME_STORAGE_KEY);
    if (!supabase && storedRole && adminRoles[storedRole]) {
      setRole(storedRole);
      setAdminName(storedName || "Demo admin");
      setAuthStep("dashboard");
    }
  }

  async function requestAdminOtp() {
    const normalizedPhone = buildAdminOtpPhone();
    if (!normalizedPhone) {
      setLoginMessage("Enter your admin phone number.");
      return;
    }
    if (!/^\+\d{8,15}$/.test(normalizedPhone)) {
      setLoginMessage("Choose a country code and enter a valid phone number.");
      return;
    }
    setIsBusy(true);
    try {
      const adminCheck = await verifyRegisteredAdminPhone(normalizedPhone);
      if (!adminCheck.ok) {
        setLoginMessage(adminCheck.message);
        return;
      }
      const result = await sendAdminOtp(normalizedPhone);
      setLoginMessage(result.message);
      if (result.ok) {
        setOtpAdminName(adminCheck.name || "Admin");
        setOtpAdminRole(adminCheck.role || "");
        setOtpTarget(normalizedPhone);
        setAuthStep("otp");
      }
    } catch (error) {
      setLoginMessage(networkErrorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  async function verifyAdminOtp() {
    Keyboard.dismiss();
    setIsBusy(true);
    try {
      const result = await verifyOtp(otpTarget, otp.trim());
      if (!result.ok) {
        setLoginMessage(result.message);
        return;
      }

      if (supabase) {
        const roleResult = await linkCurrentAdminAuthUser(otpTarget);
        if (!roleResult.ok) {
          setLoginMessage(roleResult.message);
          return;
        }
        const verifiedRole = otpAdminRole && adminRoles[otpAdminRole] ? otpAdminRole : roleResult.role;
        const verifiedName = otpAdminName || (roleResult.name && roleResult.name !== "Admin" ? roleResult.name : "Admin");
        setRole(verifiedRole);
        setAdminName(verifiedName);
        await AsyncStorage.setItem(SESSION_STORAGE_KEY, verifiedRole);
        await AsyncStorage.setItem(SESSION_NAME_STORAGE_KEY, verifiedName);
      } else {
        await AsyncStorage.setItem(SESSION_STORAGE_KEY, role);
        await AsyncStorage.setItem(SESSION_NAME_STORAGE_KEY, "Demo admin");
        setAdminName("Demo admin");
      }

      setLoginMessage("");
      setOtp("");
      setAuthStep("dashboard");
    } catch (error) {
      setLoginMessage(networkErrorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  function buildAdminOtpPhone() {
    const localNumber = adminPhone.replace(/\D/g, "").replace(/^0+/, "");
    if (!localNumber) return "";
    return `${selectedCountryCode}${localNumber}`;
  }

  async function loadMerchantApplications() {
    if (!supabase) {
      setDataMessage("Demo mode: Supabase env is not configured.");
      return;
    }

    setIsBusy(true);
    const { data, error } = await supabase.rpc("admin_list_merchant_applications");
    setIsBusy(false);

    if (error) {
      setDataMessage(error.message);
      return;
    }

    const mapped = data.map(mapSupabaseApplication);
    setApplications(mapped);
    if (mapped.length && !mapped.some((item) => item.id === selectedId)) {
      setSelectedId(mapped[0].id);
    }
    setDataMessage("");
  }

  function confirmLogout() {
    Alert.alert("Logout?", "Do you want to logout from RewardsBah! Admin?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await clearAdminSession();
          setAdminName("");
          setActivePage("merchant_approvals");
          setAuthStep("login");
        }
      }
    ]);
  }

  function closeAdminManagementPage() {
    Keyboard.dismiss();
    resetAdminForm();
    setActivePage("merchant_approvals");
  }

  function canPerform(action) {
    return adminRoles[role].actions.includes(action);
  }

  async function clearAdminSession() {
    try {
      if (supabase) await supabase.auth.signOut({ scope: "local" });
    } catch {
      // Local storage is cleared below even if Supabase cannot refresh/sign out.
    }

    await AsyncStorage.multiRemove([SESSION_STORAGE_KEY, SESSION_NAME_STORAGE_KEY, SUPABASE_AUTH_STORAGE_KEY]);
    const keys = await AsyncStorage.getAllKeys();
    const supabaseAuthKeys = keys.filter((key) => /^sb-.+-auth-token$/.test(key) || key === SUPABASE_AUTH_STORAGE_KEY);
    if (supabaseAuthKeys.length) await AsyncStorage.multiRemove(supabaseAuthKeys);
  }

  function openAction(action) {
    setModalAction(action);
    if (action === "approve") setNote("");
    if (action === "request_changes") setNote("");
    if (action === "reject") setNote("");
    if (action === "suspend") setNote("");
    if (action === "reactivate") setNote("");
  }

  function resetAdminForm() {
    setSelectedAdminId("");
    setAdminFormMode("add");
    setNewAdminName("");
    setNewAdminEmail("");
    setNewAdminPhone("");
    setNewAdminRole("review_admin");
    setNewAdminCountryCode("+60");
    setNewAdminCountryIso("MY");
    setAddAdminMessage("");
  }

  async function openAdminManagement() {
    resetAdminForm();
    setAdminManagementTab("add");
    setActivePage("admin_management");
    await loadAdminUsers();
  }

  async function loadAdminUsers() {
    if (!supabase) {
      setAdminUsers([
        {
          id: "demo-admin",
          name: adminName || "Demo admin",
          phone: buildAdminOtpPhone() || "+60123456789",
          email: "demo@rewardsbah.local",
          role,
          active: true,
          createdAt: new Date().toISOString()
        }
      ]);
      return;
    }

    setIsBusy(true);
    const { data, error } = await supabase.rpc("admin_list_admin_users");
    setIsBusy(false);

    if (error) {
      setAddAdminMessage(error.message);
      return;
    }

    setAdminUsers((data || []).map(mapAdminUser));
    setAddAdminMessage("");
  }

  function beginAddAdmin() {
    setAdminManagementTab("add");
    resetAdminForm();
  }

  function beginEditAdmin(admin) {
    const phoneParts = splitPhoneForForm(admin.phone || "");
    setAdminManagementTab("edit");
    setSelectedAdminId(admin.id);
    setAdminFormMode("edit");
    setNewAdminName(admin.name || "");
    setNewAdminEmail(admin.email || "");
    setNewAdminPhone(phoneParts.localNumber);
    setNewAdminRole(adminRoles[admin.role] ? admin.role : "review_admin");
    setNewAdminCountryCode(phoneParts.country.code);
    setNewAdminCountryIso(phoneParts.country.label);
    setAddAdminMessage("");
  }

  function switchAdminManagementTab(nextTab) {
    setAdminManagementTab(nextTab);
    setAddAdminMessage("");
    if (nextTab === "add") {
      resetAdminForm();
      return;
    }
    setSelectedAdminId("");
    setAdminFormMode("edit");
  }

  function collapseEditAdmin() {
    setSelectedAdminId("");
    setAdminFormMode("edit");
    setNewAdminName("");
    setNewAdminEmail("");
    setNewAdminPhone("");
    setNewAdminRole("review_admin");
    setNewAdminCountryCode("+60");
    setNewAdminCountryIso("MY");
    setAddAdminMessage("");
  }

  function buildNewAdminPhone() {
    const localNumber = newAdminPhone.replace(/\D/g, "").replace(/^0+/, "");
    if (!localNumber) return "";
    return `${newAdminCountryCode}${localNumber}`;
  }

  async function submitAdminDetails() {
    const adminName = newAdminName.trim();
    const adminEmail = newAdminEmail.trim().toLowerCase();
    const adminPhoneNumber = buildNewAdminPhone();
    const isEditing = adminFormMode === "edit";

    if (isEditing && !selectedAdminId) {
      setAddAdminMessage("Choose an admin to edit.");
      return;
    }

    if (!adminName) {
      setAddAdminMessage("Enter the admin name.");
      return;
    }
    if (!adminPhoneNumber && !adminEmail) {
      setAddAdminMessage("Enter at least a phone number or email.");
      return;
    }
    if (adminPhoneNumber && !/^\+\d{8,15}$/.test(adminPhoneNumber)) {
      setAddAdminMessage("Choose a country code and enter a valid phone number.");
      return;
    }
    if (adminEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
      setAddAdminMessage("Enter a valid email address.");
      return;
    }

    if (!supabase) {
      const demoAdmin = {
        id: isEditing ? selectedAdminId : `demo-admin-${Date.now()}`,
        name: adminName,
        phone: adminPhoneNumber,
        email: adminEmail,
        role: newAdminRole,
        active: true,
        createdAt: new Date().toISOString()
      };
      setAdminUsers((current) => (isEditing ? current.map((item) => (item.id === selectedAdminId ? demoAdmin : item)) : [demoAdmin, ...current]));
      if (isEditing) {
        setSelectedAdminId(demoAdmin.id);
        setAddAdminMessage(`${adminName} was updated.`);
      } else {
        resetAdminForm();
        Alert.alert("Demo mode", `${adminName} was added as ${adminRoles[newAdminRole].label}.`);
      }
      return;
    }

    setIsBusy(true);
    const { error } = await supabase.rpc("admin_upsert_admin_user", {
      input_name: adminName,
      input_phone: adminPhoneNumber || null,
      input_email: adminEmail || null,
      input_role: newAdminRole,
      input_admin_id: isEditing ? selectedAdminId : null
    });
    setIsBusy(false);

    if (error) {
      setAddAdminMessage(error.message);
      return;
    }

    await loadAdminUsers();
    if (isEditing) {
      const phoneParts = splitPhoneForForm(adminPhoneNumber);
      setNewAdminName(adminName);
      setNewAdminEmail(adminEmail);
      setNewAdminPhone(phoneParts.localNumber);
      setNewAdminCountryCode(phoneParts.country.code);
      setNewAdminCountryIso(phoneParts.country.label);
      setNewAdminRole(newAdminRole);
      setAddAdminMessage(`${adminName} was updated.`);
    } else {
      resetAdminForm();
      Alert.alert("Admin added", `${adminName} can now sign in with ${adminPhoneNumber || adminEmail}.`);
    }
  }

  function confirmToggleAdmin(admin) {
    const nextActive = !admin.active;
    Alert.alert(nextActive ? "Reactivate admin?" : "Deactivate admin?", `${admin.name || "This admin"} will ${nextActive ? "be able to sign in again" : "no longer be able to sign in"}.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: nextActive ? "Reactivate" : "Deactivate",
        style: nextActive ? "default" : "destructive",
        onPress: () => toggleAdminActive(admin, nextActive)
      }
    ]);
  }

  async function toggleAdminActive(admin, nextActive) {
    if (!supabase) {
      setAdminUsers((current) => current.map((item) => (item.id === admin.id ? { ...item, active: nextActive } : item)));
      return;
    }

    setIsBusy(true);
    const { error } = await supabase.rpc("admin_set_admin_active", {
      input_admin_id: admin.id,
      input_active: nextActive
    });
    setIsBusy(false);

    if (error) {
      setAddAdminMessage(error.message);
      return;
    }

    await loadAdminUsers();
  }

  async function applyAction() {
    if (!selected) return;

    const action = modalAction;
    const actionNote = note.trim();

    if (["reject", "request_changes", "suspend"].includes(action) && !actionNote) {
      Alert.alert("Reason required", "A reason is required for this action.");
      return;
    }

    setModalAction("");
    setNote("");

    if (supabase) {
      setIsBusy(true);
      const { data, error } = await supabase.rpc("admin_review_merchant_application", {
        input_application_id: selected.id,
        input_action: action,
        input_notes: actionNote
      });

      if (error) {
        setIsBusy(false);
        Alert.alert("Supabase error", error.message);
        return;
      }

      const updated = mapSupabaseApplication(data[0]);
      const smsResult = await sendOwnerActionSms(action, updated, actionNote);
      setIsBusy(false);
      setApplications((current) => current.map((item) => (item.id === selected.id ? updated : item)));
      setSelectedId(updated.id);
      setDataMessage(smsResult.ok ? "" : smsResult.message);
      if (action === "approve") Alert.alert("Merchant approved", `Store ID: ${updated.storeId}`);
      return;
    }

    const previousStatus = selected.status;
    let nextStatus = previousStatus;
    let storeId = selected.storeId;
    let notification = selected.notification;

    if (action === "approve") {
      nextStatus = "approved";
      storeId = storeId || generateStoreId(applications);
      notification = "Approval sent with store ID";
    }
    if (action === "reject") {
      nextStatus = "rejected";
      storeId = "";
      notification = "Rejection sent with reason";
    }
    if (action === "request_changes") {
      nextStatus = "changes_requested";
      storeId = "";
      notification = "Changes requested via SMS/Whatsapp";
    }
    if (action === "suspend") {
      nextStatus = "suspended";
      notification = "Suspension sent";
    }
    if (action === "reactivate") {
      nextStatus = "approved";
      notification = "Reactivation sent";
    }

    const updated = {
      ...selected,
      status: nextStatus,
      storeId,
      notification,
      history: [
        {
          adminId: "Demo admin",
          action,
          at: new Date().toISOString(),
          previousStatus,
          newStatus: nextStatus,
          notes: actionNote
        },
        ...selected.history
      ]
    };

    setApplications((current) => current.map((item) => (item.id === selected.id ? updated : item)));
    if (action === "approve") Alert.alert("Merchant approved", `Store ID: ${updated.storeId}`);
  }

  return (
    <SafeAreaView style={styles.shell}>
      <StatusBar barStyle="light-content" backgroundColor={palette.brand} />
      <View style={[styles.header, { paddingTop: topInset }]}>
        <View style={styles.headerText}>
          <Text style={styles.greeting}>RewardsBah! Admin</Text>
          <Text style={styles.headerName}>{screenTitle}</Text>
          {isSignedIn && adminName ? <Text style={styles.headerAdminName}>{adminName} · {adminRoles[role]?.label}</Text> : null}
        </View>
        {isSignedIn ? (
          <View style={styles.headerActions}>
            {activePage === "admin_management" ? (
              <Pressable style={styles.roundHeaderButton} onPress={closeAdminManagementPage}>
                <Ionicons name="arrow-back-outline" size={18} color="#FFFFFF" />
              </Pressable>
            ) : null}
            {role === "super_admin" && activePage === "merchant_approvals" ? (
              <Pressable style={[styles.roundHeaderButton, isBusy && styles.disabledButton]} onPress={openAdminManagement} disabled={isBusy}>
                <Ionicons name="people-outline" size={18} color="#FFFFFF" />
              </Pressable>
            ) : null}
            {activePage === "merchant_approvals" ? (
              <Pressable style={[styles.roundHeaderButton, isBusy && styles.disabledButton]} onPress={loadMerchantApplications} disabled={isBusy}>
              <Ionicons name="refresh-outline" size={18} color="#FFFFFF" />
            </Pressable>
            ) : null}
            <Pressable style={styles.roundHeaderButton} onPress={confirmLogout}>
              <Ionicons name="log-out-outline" size={18} color="#FFFFFF" />
            </Pressable>
          </View>
        ) : null}
      </View>

      {isSignedIn ? (
        activePage === "admin_management" ? (
          <AdminManagementPage
            addAdminMessage={addAdminMessage}
            adminManagementTab={adminManagementTab}
            adminUsers={adminUsers}
            beginEditAdmin={beginEditAdmin}
            bottomInset={bottomInset}
            collapseEditAdmin={collapseEditAdmin}
            confirmToggleAdmin={confirmToggleAdmin}
            isBusy={isBusy}
            newAdminCountryCode={newAdminCountryCode}
            newAdminCountryIso={newAdminCountryIso}
            newAdminEmail={newAdminEmail}
            newAdminName={newAdminName}
            newAdminPhone={newAdminPhone}
            newAdminRole={newAdminRole}
            selectedAdminId={selectedAdminId}
            setNewAdminCountryCode={setNewAdminCountryCode}
            setNewAdminCountryIso={setNewAdminCountryIso}
            setNewAdminEmail={setNewAdminEmail}
            setNewAdminName={setNewAdminName}
            setNewAdminPhone={setNewAdminPhone}
            setNewAdminRole={setNewAdminRole}
            submitAdminDetails={submitAdminDetails}
            switchAdminManagementTab={switchAdminManagementTab}
          />
        ) : (
          <AdminDashboard
            applications={applications}
            bottomInset={bottomInset}
            canPerform={canPerform}
            filter={filter}
            filteredApplications={filteredApplications}
            openAction={openAction}
            search={search}
            selected={selected}
            selectedId={selectedId}
            setFilter={setFilter}
            setSearch={setSearch}
            setSelectedId={setSelectedId}
            summary={summary}
            dataMessage={dataMessage}
          />
        )
      ) : (
        <AuthScreen
          adminPhone={adminPhone}
          otpAdminName={otpAdminName}
          otpAdminRole={otpAdminRole}
          authStep={authStep}
          isBusy={isBusy}
          loginMessage={loginMessage}
          otp={otp}
          otpTarget={otpTarget}
          requestAdminOtp={requestAdminOtp}
          selectedCountryCode={selectedCountryCode}
          selectedCountryIso={selectedCountryIso}
          setAdminPhone={setAdminPhone}
          setAuthStep={setAuthStep}
          setLoginMessage={setLoginMessage}
          setOtp={setOtp}
          setOtpAdminName={setOtpAdminName}
          setOtpAdminRole={setOtpAdminRole}
          setSelectedCountryCode={setSelectedCountryCode}
          setSelectedCountryIso={setSelectedCountryIso}
          verifyAdminOtp={verifyAdminOtp}
        />
      )}

      <Modal visible={Boolean(modalAction)} transparent animationType="none" onRequestClose={() => setModalAction("")}>
        <KeyboardAvoidingView style={styles.modalKeyboardAvoider} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => {
              Keyboard.dismiss();
              setModalAction("");
            }}
          >
            <Pressable style={styles.modal} onPress={(event) => event.stopPropagation()}>
              <Text style={styles.modalTitle}>{modalAction.replace("_", " ")}</Text>
              {["approve", "request_changes", "reject", "suspend", "reactivate"].includes(modalAction) ? null : <Text style={styles.modalCopy}>This action will be saved to the merchant approval audit log.</Text>}
              <TextInput
                multiline
                onChangeText={setNote}
                placeholder="Reason or admin note"
                placeholderTextColor={palette.soft}
                style={[styles.textField, styles.noteInput]}
                value={note}
              />
              <View style={styles.modalActions}>
                <Pressable style={styles.secondaryButton} onPress={() => setModalAction("")}>
                  <Text style={styles.secondaryText}>Cancel</Text>
                </Pressable>
                <Pressable style={[styles.primaryButton, isBusy && styles.disabledButton]} onPress={applyAction} disabled={isBusy}>
                  <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.primaryText}>Confirm</Text>
                </Pressable>
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

    </SafeAreaView>
  );
}

function AuthScreen({
  adminPhone,
  otpAdminName,
  otpAdminRole,
  authStep,
  isBusy,
  loginMessage,
  otp,
  otpTarget,
  requestAdminOtp,
  selectedCountryCode,
  selectedCountryIso,
  setAdminPhone,
  setAuthStep,
  setLoginMessage,
  setOtp,
  setOtpAdminName,
  setOtpAdminRole,
  setSelectedCountryCode,
  setSelectedCountryIso,
  verifyAdminOtp
}) {
  function handleOtpChange(value) {
    setOtp(value);
    if (value.replace(/\D/g, "").length >= 6) {
      Keyboard.dismiss();
    }
  }

  if (authStep === "otp") {
    return (
      <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
        <View style={styles.loginWrap}>
          <View style={styles.lockedIcon}>
            <Ionicons name="shield-checkmark-outline" size={48} color={palette.brand} />
          </View>
          {otpAdminName ? (
            <View style={styles.adminSummary}>
              <Text style={styles.summaryLabel}>Admin</Text>
              <Text style={styles.summaryTitle}>{otpAdminName}</Text>
              {otpAdminRole ? <Text style={styles.summaryCopy}>{adminRoles[otpAdminRole]?.label || otpAdminRole}</Text> : null}
            </View>
          ) : null}
          <Field label="OTP code" value={otp} onChangeText={handleOtpChange} placeholder="123456" keyboardType="number-pad" maxLength={6} textContentType="oneTimeCode" />
          {loginMessage ? <Notice message={loginMessage} /> : null}
          <Pressable style={[styles.primaryButton, isBusy && styles.disabledButton]} onPress={verifyAdminOtp} disabled={isBusy}>
            <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
            <Text style={styles.primaryText}>{isBusy ? "Verifying..." : "Verify"}</Text>
          </Pressable>
          <Pressable
            style={styles.secondaryButton}
            onPress={() => {
              Keyboard.dismiss();
              setLoginMessage("");
              setOtpAdminName("");
              setOtpAdminRole("");
              setAuthStep("login");
            }}
          >
            <Text style={styles.secondaryText}>Use another phone number</Text>
          </Pressable>
        </View>
      </TouchableWithoutFeedback>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.authScroll} keyboardShouldPersistTaps="handled" onTouchStart={Keyboard.dismiss}>
      <View style={styles.lockedIcon}>
        <Ionicons name="shield-outline" size={48} color={palette.brand} />
      </View>
      <Text style={styles.lockedCopy}>Sign in with your registered admin phone number to review store details.</Text>
      <PhoneNumberField
        label="Admin phone number"
        phone={adminPhone}
        selectedCountryCode={selectedCountryCode}
        selectedCountryIso={selectedCountryIso}
        setPhone={setAdminPhone}
        setSelectedCountryCode={setSelectedCountryCode}
        setSelectedCountryIso={setSelectedCountryIso}
      />
      {loginMessage ? <Notice message={loginMessage} /> : null}
      <Pressable style={[styles.primaryButton, isBusy && styles.disabledButton]} onPress={requestAdminOtp} disabled={isBusy}>
        <Ionicons name="keypad-outline" size={18} color="#FFFFFF" />
        <Text style={styles.primaryText}>{isBusy ? "Sending..." : "Send OTP"}</Text>
      </Pressable>
    </ScrollView>
  );
}

function AdminManagementPage({
  addAdminMessage,
  adminManagementTab,
  adminUsers,
  beginEditAdmin,
  bottomInset,
  collapseEditAdmin,
  confirmToggleAdmin,
  isBusy,
  newAdminCountryCode,
  newAdminCountryIso,
  newAdminEmail,
  newAdminName,
  newAdminPhone,
  newAdminRole,
  selectedAdminId,
  setNewAdminCountryCode,
  setNewAdminCountryIso,
  setNewAdminEmail,
  setNewAdminName,
  setNewAdminPhone,
  setNewAdminRole,
  submitAdminDetails,
  switchAdminManagementTab
}) {
  return (
    <KeyboardAvoidingView style={styles.keyboardPage} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[styles.content, { paddingBottom: 120 + bottomInset }]}
        keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
        keyboardShouldPersistTaps="handled"
        onTouchStart={Keyboard.dismiss}
        showsVerticalScrollIndicator={false}
      >
      <View style={styles.tabRow}>
        <Pressable style={[styles.tabButton, adminManagementTab === "add" && styles.tabButtonActive]} onPress={() => switchAdminManagementTab("add")}>
          <Text style={[styles.tabText, adminManagementTab === "add" && styles.tabTextActive]}>Add</Text>
        </Pressable>
        <Pressable style={[styles.tabButton, adminManagementTab === "edit" && styles.tabButtonActive]} onPress={() => switchAdminManagementTab("edit")}>
          <Text style={[styles.tabText, adminManagementTab === "edit" && styles.tabTextActive]}>Edit</Text>
        </Pressable>
      </View>

      {adminManagementTab === "edit" ? (
        <View style={styles.adminList}>
          {adminUsers.map((admin) => {
            const expanded = selectedAdminId === admin.id;
            return (
              <View key={admin.id} style={[styles.adminRow, expanded && styles.adminRowSelected]}>
                <View style={styles.adminRowHeader}>
                  <View style={styles.adminAvatar}>
                    <Ionicons name={admin.active ? "person-circle-outline" : "person-remove-outline"} size={24} color={admin.active ? palette.brand : palette.soft} />
                  </View>
                  <View style={styles.adminRowText}>
                    <View style={styles.adminNameRow}>
                      <Text style={styles.adminRowTitle}>{admin.name || "Unnamed admin"}</Text>
                      <Text style={[styles.adminStatusPill, !admin.active && styles.adminStatusPillInactive]}>{admin.active ? "Active" : "Inactive"}</Text>
                    </View>
                    <Text style={styles.adminRowMeta}>{adminRoles[admin.role]?.label || admin.role}</Text>
                    <Text style={styles.adminRowMeta}>{admin.phone || admin.email || "No contact"}</Text>
                  </View>
                  <View style={styles.adminRowActions}>
                    <Pressable style={styles.adminActionButton} onPress={() => (expanded ? collapseEditAdmin() : beginEditAdmin(admin))} disabled={isBusy}>
                      <Ionicons name={expanded ? "chevron-up-outline" : "create-outline"} size={16} color={palette.brand} />
                    </Pressable>
                    <Pressable style={styles.adminActionButton} onPress={() => confirmToggleAdmin(admin)} disabled={isBusy}>
                      <Ionicons name={admin.active ? "pause-circle-outline" : "play-circle-outline"} size={16} color={admin.active ? palette.closed : palette.open} />
                    </Pressable>
                  </View>
                </View>
                {expanded ? (
                  <View style={styles.inlineEditForm}>
                    <Field label="Admin name" value={newAdminName} onChangeText={setNewAdminName} placeholder="Full name" textContentType="name" />
                    <PhoneNumberField
                      label="Admin phone number"
                      phone={newAdminPhone}
                      selectedCountryCode={newAdminCountryCode}
                      selectedCountryIso={newAdminCountryIso}
                      setPhone={setNewAdminPhone}
                      setSelectedCountryCode={setNewAdminCountryCode}
                      setSelectedCountryIso={setNewAdminCountryIso}
                    />
                    <Field label="Email address" value={newAdminEmail} onChangeText={setNewAdminEmail} placeholder="admin@example.com" keyboardType="email-address" autoCapitalize="none" textContentType="emailAddress" />
                    <View style={styles.adminRoleField}>
                      <Text style={styles.inputLabel}>Admin role</Text>
                      <View style={styles.roleRow}>
                        {Object.entries(adminRoles).map(([key, value]) => (
                          <Pressable key={key} onPress={() => setNewAdminRole(key)} style={[styles.roleChip, newAdminRole === key && styles.roleActive]}>
                            <Text style={[styles.roleText, newAdminRole === key && styles.roleTextActive]}>{value.label}</Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                    {addAdminMessage ? <Notice message={addAdminMessage} /> : null}
                    <View style={styles.modalActions}>
                      <Pressable style={styles.secondaryButton} onPress={collapseEditAdmin} disabled={isBusy}>
                        <Text style={styles.secondaryText}>Cancel</Text>
                      </Pressable>
                      <Pressable style={[styles.primaryButton, isBusy && styles.disabledButton]} onPress={submitAdminDetails} disabled={isBusy}>
                        <Ionicons name="save-outline" size={18} color="#FFFFFF" />
                        <Text style={styles.primaryText}>{isBusy ? "Saving..." : "Save changes"}</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : null}
              </View>
            );
          })}
          {!adminUsers.length ? <Text style={styles.emptyText}>No admins found.</Text> : null}
        </View>
      ) : null}

      {adminManagementTab === "add" ? (
        <>
          <Field label="Admin name" value={newAdminName} onChangeText={setNewAdminName} placeholder="Full name" textContentType="name" />
          <PhoneNumberField
            label="Admin phone number"
            phone={newAdminPhone}
            selectedCountryCode={newAdminCountryCode}
            selectedCountryIso={newAdminCountryIso}
            setPhone={setNewAdminPhone}
            setSelectedCountryCode={setNewAdminCountryCode}
            setSelectedCountryIso={setNewAdminCountryIso}
          />
          <Field label="Email address" value={newAdminEmail} onChangeText={setNewAdminEmail} placeholder="admin@example.com" keyboardType="email-address" autoCapitalize="none" textContentType="emailAddress" />
          <View style={styles.adminRoleField}>
            <Text style={styles.inputLabel}>Admin role</Text>
            <View style={styles.roleRow}>
              {Object.entries(adminRoles).map(([key, value]) => (
                <Pressable key={key} onPress={() => setNewAdminRole(key)} style={[styles.roleChip, newAdminRole === key && styles.roleActive]}>
                  <Text style={[styles.roleText, newAdminRole === key && styles.roleTextActive]}>{value.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </>
      ) : null}
      {adminManagementTab === "add" && addAdminMessage ? <Notice message={addAdminMessage} /> : null}
      {adminManagementTab === "add" ? (
        <View style={styles.adminPageActions}>
          <Pressable style={[styles.primaryButton, styles.adminPagePrimaryButton, isBusy && styles.disabledButton]} onPress={submitAdminDetails} disabled={isBusy}>
            <Ionicons name="person-add-outline" size={18} color="#FFFFFF" />
            <Text style={styles.primaryText}>{isBusy ? "Saving..." : "Add admin"}</Text>
          </Pressable>
        </View>
      ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function AdminDashboard({
  applications,
  bottomInset,
  canPerform,
  dataMessage,
  filter,
  filteredApplications,
  openAction,
  search,
  selected,
  selectedId,
  setFilter,
  setSearch,
  setSelectedId,
  summary
}) {
  const scrollRef = useRef(null);
  const detailY = useRef(0);

  function openApplicationDetail(id) {
    setSelectedId(id);
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ y: Math.max(detailY.current - 12, 0), animated: true });
    });
  }

  return (
    <ScrollView
      ref={scrollRef}
      contentContainerStyle={[styles.content, { paddingBottom: 32 + bottomInset }]}
      keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
      keyboardShouldPersistTaps="handled"
      onTouchStart={Keyboard.dismiss}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.reviewHero}>
        <View style={styles.heroText}>
          <Text style={styles.heroLabel}>Approval queue</Text>
          <Text style={styles.heroTitle}>{summary.pending_review + summary.changes_requested} need review</Text>
        </View>
        <View style={styles.heroIcon}>
          <Ionicons name="storefront-outline" size={28} color="#FFFFFF" />
        </View>
      </View>

      {dataMessage ? <Notice message={dataMessage} /> : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.metrics}>
        {Object.entries(statuses).map(([key, value]) => (
          <Pressable key={key} onPress={() => setFilter(key)} style={[styles.metric, filter === key && styles.metricActive]}>
            <Text style={styles.metricNumber}>{summary[key]}</Text>
            <Text style={styles.metricLabel}>{value.label}</Text>
          </Pressable>
        ))}
        <Pressable onPress={() => setFilter("all")} style={[styles.metric, filter === "all" && styles.metricActive]}>
          <Text style={styles.metricNumber}>{applications.length}</Text>
          <Text style={styles.metricLabel}>All</Text>
        </Pressable>
      </ScrollView>

      <Field label="Search applications" value={search} onChangeText={setSearch} placeholder="Store name, Application ID / Store ID, Category" />

      <SectionTitle title="Merchant applications" />
      <View style={styles.nearbyList}>
        {filteredApplications.map((item) => (
          <Pressable key={item.id} onPress={() => openApplicationDetail(item.id)} style={[styles.applicationRow, selectedId === item.id && styles.selectedRow]}>
            <View style={styles.historyIcon}>
              <Ionicons name={getCategoryIcon(item.category)} size={21} color={palette.brand} />
            </View>
            <View style={styles.historyText}>
              <Text style={styles.cardTitle}>{item.storeName}</Text>
              <Text style={styles.cardSub}>{item.storeId || item.applicationCode || item.id} · {item.category}</Text>
            </View>
            <StatusBadge status={item.status} />
          </Pressable>
        ))}
        {!filteredApplications.length ? <Text style={styles.emptyText}>No merchant applications match this filter.</Text> : null}
      </View>

      <View onLayout={(event) => { detailY.current = event.nativeEvent.layout.y; }}>
        <SectionTitle title="Application detail" />
        {selected ? (
          <MerchantDetail selected={selected} canPerform={canPerform} openAction={openAction} />
        ) : (
          <Text style={styles.emptyText}>No application details for this filter.</Text>
        )}
      </View>
    </ScrollView>
  );
}

function MerchantDetail({ selected, canPerform, openAction }) {
  const canApprove = ["pending_review", "changes_requested", "rejected"].includes(selected.status);
  const canReject = ["pending_review", "changes_requested"].includes(selected.status);
  const canRequestChanges = ["pending_review", "changes_requested", "rejected"].includes(selected.status);
  const canSuspend = selected.status === "approved";
  const canReactivate = selected.status === "suspended";

  return (
    <View style={styles.detailCard}>
      <View style={styles.detailHeader}>
        <View style={styles.historyIcon}>
          <MaterialCommunityIcons name="store-check-outline" size={24} color={palette.brand} />
        </View>
        <View style={styles.historyText}>
          <Text style={styles.detailTitle}>{selected.storeName}</Text>
        </View>
        <StatusBadge status={selected.status} />
      </View>

      <Info label="Application ID" value={selected.applicationCode || selected.id} />
      <Info label="Store ID" value={selected.storeId || "Assigned after approval"} />
      <Info label="Owner name" value={selected.ownerName} />
      <OwnerPhoneInfo value={selected.phone} />
      <Info label="Category" value={selected.category} />
      <Info label="Store labels" value={formatStoreLabels(selected.storeLabels)} />
      <Info label="Store type" value={selected.storeType} />
      <BusinessProof value={selected.businessProof} />
      <AddressInfo value={selected.location} />
      <Info label="Notification" value={selected.notification} />

      <View style={styles.actionGrid}>
        <ApprovalButton icon="checkmark-circle-outline" title="Approve" disabled={!canPerform("approve") || !canApprove} onPress={() => openAction("approve")} />
        <ApprovalButton icon="create-outline" title="Changes" disabled={!canPerform("request_changes") || !canRequestChanges} onPress={() => openAction("request_changes")} />
        <ApprovalButton icon="close-circle-outline" title="Reject" disabled={!canPerform("reject") || !canReject} onPress={() => openAction("reject")} />
        <ApprovalButton icon="pause-circle-outline" title={canReactivate ? "Reactivate" : "Suspend"} disabled={!(canPerform("suspend") || canPerform("reactivate")) || (!canSuspend && !canReactivate)} onPress={() => openAction(canReactivate ? "reactivate" : "suspend")} />
      </View>

      <SectionTitle title="Review history" />
      <View style={styles.nearbyList}>
        {selected.history.map((item, index) => (
          <View key={`${item.at}-${index}`} style={styles.historyRow}>
            <View style={styles.historyText}>
              <Text style={styles.cardTitle}>{item.action.replace("_", " ")}</Text>
              <Text style={styles.cardSub}>{item.adminId} · {item.previousStatus || "new"} to {item.newStatus}</Text>
              <Text style={styles.historyNote}>{item.notes}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

function Field({ autoCapitalize, keyboardType, label, maxLength, onChangeText, placeholder, textContentType, value }) {
  return (
    <View style={styles.fieldBlock}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType}
        maxLength={maxLength}
        placeholder={placeholder}
        placeholderTextColor={palette.soft}
        textContentType={textContentType}
        value={value}
        onChangeText={onChangeText}
        style={styles.textField}
      />
    </View>
  );
}

function PhoneNumberField({ label, phone, selectedCountryCode, selectedCountryIso, setPhone, setSelectedCountryCode, setSelectedCountryIso }) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const selectedCountry = countryCodes.find((country) => country.label === selectedCountryIso) || countryCodes.find((country) => country.code === selectedCountryCode) || countryCodes[0];
  const selectedPhoneHint = phoneNumberHint(selectedCountry);
  const filteredCountryCodes = useMemo(() => {
    const needle = countrySearch.trim().toLowerCase();
    if (!needle) return countryCodes;
    return countryCodes.filter((country) => `${country.name} ${country.label} ${country.code}`.toLowerCase().includes(needle));
  }, [countrySearch]);

  function chooseCountry(country) {
    setSelectedCountryCode(country.code);
    setSelectedCountryIso(country.label);
    setCountrySearch("");
    setDropdownOpen(false);
  }

  return (
    <View style={styles.phoneFieldBlock}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View style={styles.phoneInputWrap}>
        <Pressable hitSlop={8} style={styles.countryInlineButton} onPress={() => setDropdownOpen((value) => !value)}>
          <Text style={styles.countryFlag}>{flagEmoji(selectedCountry.label)}</Text>
          <Text style={styles.countryInlineLabel}>{selectedCountry.label}</Text>
          <Text style={styles.countryInlineCode}>{selectedCountry.code}</Text>
          <Ionicons name={dropdownOpen ? "chevron-up" : "chevron-down"} size={15} color={palette.muted} />
        </Pressable>
        <TextInput
          keyboardType={Platform.OS === "ios" ? "number-pad" : "phone-pad"}
          placeholder={selectedPhoneHint}
          placeholderTextColor={palette.soft}
          value={phone}
          onChangeText={setPhone}
          textContentType="telephoneNumber"
          style={styles.phoneInlineInput}
        />
      </View>
      <Text style={styles.phoneHintText}>Example: {selectedCountry.code} {selectedPhoneHint}</Text>
      {dropdownOpen && (
        <View style={styles.countryDropdown}>
          <View style={styles.countrySearchBox}>
            <Ionicons name="search" size={15} color={palette.soft} />
            <TextInput
              placeholder="Search country or code"
              placeholderTextColor={palette.soft}
              value={countrySearch}
              onChangeText={setCountrySearch}
              style={styles.countrySearchInput}
            />
          </View>
          <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={styles.countryDropdownList}>
            {filteredCountryCodes.map((country) => {
              const active = country.label === selectedCountryIso;
              return (
                <Pressable key={`${country.label}-${country.code}`} android_ripple={{ color: "#EEF4FF" }} style={styles.countryDropdownRow} onPress={() => chooseCountry(country)}>
                  <Text style={styles.countryDropdownFlag}>{flagEmoji(country.label)}</Text>
                  <View style={styles.countryDropdownText}>
                    <Text style={[styles.countryDropdownName, active && styles.countryDropdownNameActive]}>{country.name}</Text>
                    <Text style={styles.countryDropdownMeta}>{country.label} {country.code}</Text>
                  </View>
                  {active && <Ionicons name="checkmark-circle" size={18} color={palette.brand} />}
                </Pressable>
              );
            })}
            {filteredCountryCodes.length === 0 ? <Text style={styles.countryEmptyText}>No country found</Text> : null}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

function Notice({ message }) {
  return (
    <View style={styles.notice}>
      <Ionicons name="information-circle-outline" size={17} color={palette.brand2} />
      <Text style={styles.noticeText}>{message}</Text>
    </View>
  );
}

function Info({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

function OwnerPhoneInfo({ value }) {
  const phone = value || "";
  const phoneDigits = phone.replace(/\D/g, "");

  async function openPhoneAction(url, fallbackMessage) {
    if (!phone) return;
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
    } else {
      Alert.alert("Unavailable", fallbackMessage);
    }
  }

  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>Owner phone number</Text>
      <View style={styles.phoneValueRow}>
        <Text style={[styles.infoValue, styles.phoneValue]}>{phone || "No phone submitted"}</Text>
        <View style={styles.phoneActionRow}>
          <Pressable style={styles.phoneActionButton} onPress={() => openPhoneAction(`tel:${phone}`, "Unable to start a phone call on this device.")} disabled={!phone}>
            <Ionicons name="call-outline" size={16} color={palette.brand} />
          </Pressable>
          <Pressable style={styles.phoneActionButton} onPress={() => openPhoneAction(`sms:${phone}`, "Unable to open SMS on this device.")} disabled={!phone}>
            <Ionicons name="chatbubble-outline" size={16} color={palette.brand} />
          </Pressable>
          <Pressable style={styles.phoneActionButton} onPress={() => openPhoneAction(`https://wa.me/${phoneDigits}`, "Unable to open WhatsApp on this device.")} disabled={!phoneDigits}>
            <Ionicons name="logo-whatsapp" size={16} color={palette.brand} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function AddressInfo({ value }) {
  function openUrl(url) {
    return Linking.openURL(url);
  }

  async function openIosAddress(query) {
    const appleMapsUrl = `maps://?q=${query}`;
    const googleMapsUrl = `comgooglemaps://?q=${query}`;
    const googleMapsWebUrl = `https://www.google.com/maps/search/?api=1&query=${query}`;
    const canOpenGoogleMaps = await Linking.canOpenURL(googleMapsUrl);
    const options = ["Apple Maps", "Google Maps", "Cancel"];
    const cancelButtonIndex = 2;

    ActionSheetIOS.showActionSheetWithOptions(
      {
        cancelButtonIndex,
        options,
        title: "Open address with"
      },
      async (buttonIndex) => {
        try {
          if (buttonIndex === 0) await openUrl(appleMapsUrl);
          if (buttonIndex === 1) await openUrl(canOpenGoogleMaps ? googleMapsUrl : googleMapsWebUrl);
        } catch {
          Alert.alert("Map unavailable", "Unable to open this address in maps.");
        }
      }
    );
  }

  async function openAddress() {
    if (!value) return;
    const query = encodeURIComponent(value);
    const geoUrl = `geo:0,0?q=${query}`;
    const fallbackUrl = `https://www.openstreetmap.org/search?query=${query}`;

    try {
      if (Platform.OS === "android") {
        await IntentLauncher.startActivityAsync("android.intent.action.VIEW", { data: geoUrl });
        return;
      }
      if (Platform.OS === "ios") {
        await openIosAddress(query);
        return;
      }
      await Linking.openURL(fallbackUrl);
    } catch {
      Alert.alert("Map unavailable", "Unable to open this address in maps.");
    }
  }

  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>Address</Text>
      <View style={styles.addressValueRow}>
        <Text style={[styles.infoValue, styles.addressValue]}>{value || "No address submitted"}</Text>
        <Pressable style={styles.infoIconButton} onPress={openAddress} disabled={!value}>
          <Ionicons name="map-outline" size={16} color={palette.brand} />
        </Pressable>
      </View>
    </View>
  );
}

function BusinessProof({ value }) {
  const hasImage = typeof value === "string" && /^https?:\/\//i.test(value);
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>Business proof</Text>
      {hasImage ? (
        <Image source={{ uri: value }} style={styles.businessProofImage} resizeMode="contain" />
      ) : (
        <Text style={styles.infoValue}>{value || "No image submitted"}</Text>
      )}
    </View>
  );
}

function ApprovalButton({ disabled, icon, onPress, title }) {
  return (
    <Pressable disabled={disabled} onPress={onPress} style={[styles.actionTile, disabled && styles.disabledButton]}>
      <View style={styles.actionIcon}>
        <Ionicons name={icon} size={22} color={palette.brand} />
      </View>
      <Text style={styles.actionTitle}>{title}</Text>
    </Pressable>
  );
}

function SectionTitle({ title }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

function StatusBadge({ status }) {
  const statusConfig = statuses[status];
  const isOpen = statusConfig.tone === "open";
  const isClosed = statusConfig.tone === "closed";
  return (
    <View style={[styles.statusBadge, isClosed && styles.statusBadgeClosed, statusConfig.tone === "warning" && styles.statusBadgeWarning]}>
      <View style={[styles.statusDot, !isOpen && styles.statusDotClosed, statusConfig.tone === "warning" && styles.statusDotWarning]} />
      <Text style={[styles.statusText, !isOpen && styles.statusTextClosed, statusConfig.tone === "warning" && styles.statusTextWarning]}>{statusConfig.label}</Text>
    </View>
  );
}

function generateStoreId(applications, date = new Date()) {
  let bucketDate = new Date(date);
  const used = new Set(applications.map((item) => item.storeId).filter(Boolean));

  for (let dayOffset = 0; dayOffset < 3660; dayOffset += 1) {
    const year = String(bucketDate.getFullYear()).slice(-2);
    const month = String(bucketDate.getMonth() + 1).padStart(2, "0");
    const day = String(bucketDate.getDate()).padStart(2, "0");
    const bucket = `${year}${month}${day}`;

    for (let index = 1; index <= 999; index += 1) {
      const candidate = `RB-SDK-${bucket}-${String(index).padStart(3, "0")}`;
      if (!used.has(candidate)) return candidate;
    }

    bucketDate = new Date(bucketDate.getFullYear(), bucketDate.getMonth(), bucketDate.getDate() + 1);
  }

  throw new Error("No Store IDs are available.");
}

function mapSupabaseApplication(row) {
  const history = Array.isArray(row.history) ? row.history : [];
  return {
    id: row.id,
    applicationCode: row.application_code || row.id,
    storeId: row.store_id || "",
    storeName: row.store_name || "Unnamed store",
    ownerName: row.owner_name || "Merchant owner",
    phone: row.phone || "",
    category: row.category || "Store",
    location: row.location || "Sandakan",
    status: row.status === "pending" ? "pending_review" : row.status,
    storeType: row.store_type || "Physical store",
    storeLabels: Array.isArray(row.store_labels) ? row.store_labels : [],
    businessProof: row.business_proof || "Submitted through merchant registration",
    photos: Array.isArray(row.photos) ? row.photos : ["Store registration"],
    submittedAt: row.submitted_at,
    notification: row.notification || "Not sent",
    history: history.map((item) => ({
      adminId: item.adminId || item.admin_identifier || "system",
      action: item.action || "submitted",
      at: item.at || item.created_at || row.submitted_at,
      previousStatus: item.previousStatus || item.previous_status || "",
      newStatus: item.newStatus || item.new_status || row.status,
      notes: item.notes || ""
    }))
  };
}

function mapAdminUser(row) {
  return {
    id: row.id,
    name: row.name || "Unnamed admin",
    phone: row.phone || "",
    email: row.email || "",
    role: row.role || "review_admin",
    active: row.active !== false,
    createdAt: row.created_at
  };
}

function splitPhoneForForm(phone = "") {
  const normalized = phone.trim();
  const sortedCountries = [...countryCodes].sort((a, b) => b.code.length - a.code.length);
  const country = sortedCountries.find((item) => normalized.startsWith(item.code)) || countryCodes[0];
  return {
    country,
    localNumber: normalized.startsWith(country.code) ? normalized.slice(country.code.length).trim() : normalized.replace(/^\+/, "")
  };
}

async function sendOwnerActionSms(action, application, notes) {
  if (!supabase) {
    return { ok: false, message: "SMS sending requires Supabase." };
  }

  const { data, error } = await supabase.functions.invoke("send-owner-sms", {
    body: {
      action,
      notes,
      ownerPhone: application.phone,
      applicationCode: application.applicationCode,
      status: application.status,
      storeId: application.storeId,
      storeName: application.storeName
    }
  });

  if (error) {
    return { ok: false, message: `SMS was not sent: ${error.message}` };
  }

  if (!data?.sent) {
    return { ok: false, message: data?.message || "SMS was not sent." };
  }

  return { ok: true };
}

async function sendAdminOtp(target) {
  if (!supabase) {
    return { ok: true, message: `Enter the OTP sent to ${maskPhone(target)}.` };
  }

  const options = target.includes("@") ? { email: target } : { phone: target };
  const { error } = await supabase.auth.signInWithOtp(options);
  if (error) return { ok: false, message: error.message };
  return { ok: true, message: `Enter the OTP sent to ${maskPhone(target)}.` };
}

function networkErrorMessage(error) {
  const message = error?.message || String(error || "");
  if (/network request failed|fetch failed|failed to fetch|network/i.test(message)) {
    return "Network request failed. Check your internet connection and try again.";
  }
  return message || "Something went wrong. Please try again.";
}

function maskPhone(phone = "") {
  const digits = phone.replace(/\D/g, "");
  if (digits.length <= 4) return phone;
  return `${phone.startsWith("+") ? "+" : ""}${digits.slice(0, 2)} ***** ${digits.slice(-4)}`;
}

async function verifyRegisteredAdminPhone(phone) {
  if (!supabase) {
    return { ok: true, name: "Demo admin", role: "super_admin" };
  }

  const { data, error } = await supabase.rpc("lookup_registered_admin_by_phone", {
    input_phone: phone
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  const admin = Array.isArray(data) ? data[0] : data;
  if (!admin) {
    return { ok: false, message: "This phone number is not registered as a RewardsBah! admin." };
  }

  return { ok: true, name: admin.name || "Admin", role: admin.role || "" };
}

async function verifyOtp(target, token) {
  if (!supabase) {
    return token === DEMO_ADMIN_OTP ? { ok: true } : { ok: false, message: "Invalid or expired OTP. Use 123456 for this demo build." };
  }

  const payload = target.includes("@") ? { email: target, token, type: "email" } : { phone: target, token, type: "sms" };
  const { error } = await supabase.auth.verifyOtp(payload);
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}

async function fetchCurrentAdminRole() {
  const profileResult = await fetchCurrentAdminProfile();
  if (profileResult.ok) return profileResult;

  const { data, error } = await supabase.rpc("current_admin_role");
  if (error) return { ok: false, message: error.message };
  if (!data || !adminRoles[data]) {
    return { ok: false, message: "This login is not registered as a RewardsBah admin." };
  }
  return { ok: true, role: data, name: "Admin" };
}

async function fetchCurrentAdminProfile() {
  const { data, error } = await supabase.rpc("current_admin_profile");
  if (error) return { ok: false, message: error.message };
  const profile = Array.isArray(data) ? data[0] : data;
  if (!profile || !adminRoles[profile.role]) {
    return { ok: false, message: "This login is not registered as a RewardsBah admin." };
  }
  return { ok: true, role: profile.role, name: profile.name || "Admin" };
}

async function linkCurrentAdminAuthUser(phone) {
  const { data, error } = await supabase.rpc("link_current_admin_auth_user", {
    input_phone: phone
  });
  if (error) return { ok: false, message: error.message };

  const profile = Array.isArray(data) ? data[0] : data;
  if (!profile || !adminRoles[profile.role]) {
    return fetchCurrentAdminRole();
  }
  return { ok: true, role: profile.role, name: profile.name || "Admin" };
}

const styles = StyleSheet.create({
  shell: { flex: 1, backgroundColor: palette.bg },
  header: {
    alignItems: "center",
    backgroundColor: palette.brand,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingBottom: 18,
    paddingHorizontal: 16
  },
  headerText: { flex: 1, paddingRight: 12 },
  headerActions: { flexDirection: "row", gap: 8 },
  greeting: { color: "rgba(255,255,255,0.70)", fontSize: 11, fontWeight: "600" },
  headerName: { color: "#FFFFFF", fontSize: 20, fontWeight: "900", letterSpacing: 0, marginTop: 2 },
  headerAdminName: { color: "#BFE3FF", fontSize: 12, fontWeight: "700", marginTop: 3 },
  roundHeaderButton: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 17,
    height: 34,
    justifyContent: "center",
    width: 34
  },
  content: { paddingHorizontal: 14, paddingTop: 14 },
  keyboardPage: { flex: 1 },
  authScroll: { flexGrow: 1, justifyContent: "center", padding: 24, paddingBottom: 36 },
  loginWrap: { flex: 1, justifyContent: "center", padding: 24 },
  lockedIcon: { alignItems: "center", backgroundColor: "#EEF4FF", borderRadius: 24, height: 82, justifyContent: "center", width: 82 },
  lockedTitle: { color: palette.text, fontSize: 26, fontWeight: "900", letterSpacing: 0, marginTop: 16 },
  lockedCopy: { color: palette.muted, fontSize: 14, lineHeight: 20, marginBottom: 8, marginTop: 8 },
  adminSummary: {
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 10,
    padding: 13
  },
  summaryLabel: { color: palette.muted, fontSize: 11, fontWeight: "900", textTransform: "uppercase" },
  summaryTitle: { color: palette.text, fontSize: 16, fontWeight: "900", marginTop: 3 },
  summaryCopy: { color: palette.muted, fontSize: 13, marginTop: 2 },
  reviewHero: {
    alignItems: "center",
    backgroundColor: palette.brand,
    borderRadius: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 18
  },
  heroText: { flex: 1, paddingRight: 12 },
  heroLabel: { color: "rgba(255,255,255,0.72)", fontSize: 11, fontWeight: "900", letterSpacing: 0.5, textTransform: "uppercase" },
  heroTitle: { color: "#FFFFFF", fontSize: 24, fontWeight: "900", letterSpacing: 0, marginTop: 4 },
  heroCopy: { color: "rgba(255,255,255,0.78)", fontSize: 13, marginTop: 6 },
  heroIcon: { alignItems: "center", backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 16, height: 54, justifyContent: "center", width: 54 },
  metrics: { gap: 9, paddingVertical: 12 },
  metric: {
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderRadius: 14,
    borderWidth: 1,
    minHeight: 80,
    padding: 12,
    width: 112
  },
  metricActive: { borderColor: palette.brand, borderWidth: 2 },
  metricNumber: { color: palette.text, fontSize: 24, fontWeight: "900" },
  metricLabel: { color: palette.muted, fontSize: 12, fontWeight: "900", marginTop: 2 },
  fieldBlock: { marginTop: 12 },
  inputLabel: { color: palette.muted, fontSize: 12, fontWeight: "900", marginBottom: 7 },
  phoneFieldBlock: { marginTop: 12 },
  phoneInputWrap: {
    alignItems: "center",
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    minHeight: 50,
    overflow: "hidden"
  },
  countryInlineButton: {
    alignItems: "center",
    borderRightColor: palette.border,
    borderRightWidth: 1,
    flexDirection: "row",
    gap: 5,
    minHeight: 50,
    paddingHorizontal: 10
  },
  countryFlag: { fontSize: 18 },
  countryInlineLabel: { color: palette.muted, fontSize: 12, fontWeight: "900" },
  countryInlineCode: { color: palette.text, fontSize: 14, fontWeight: "900" },
  phoneInlineInput: {
    color: palette.text,
    flex: 1,
    fontSize: 14,
    minHeight: 50,
    minWidth: 0,
    paddingHorizontal: 12
  },
  phoneHintText: { color: palette.soft, fontSize: 11, fontWeight: "700", marginTop: 6 },
  countryDropdown: {
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 6,
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12
  },
  countrySearchBox: {
    alignItems: "center",
    borderBottomColor: palette.border,
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 12
  },
  countrySearchInput: {
    color: palette.text,
    flex: 1,
    fontSize: 13,
    minHeight: 44,
    padding: 0
  },
  countryDropdownList: { maxHeight: 260 },
  countryDropdownRow: {
    alignItems: "center",
    borderBottomColor: palette.border,
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 11,
    minHeight: 52,
    paddingHorizontal: 13
  },
  countryDropdownFlag: { fontSize: 20 },
  countryDropdownText: { flex: 1 },
  countryDropdownName: { color: palette.text, fontSize: 14, fontWeight: "900" },
  countryDropdownNameActive: { color: palette.brand },
  countryDropdownMeta: { color: palette.muted, fontSize: 12, fontWeight: "700", marginTop: 2 },
  countryEmptyText: { color: palette.muted, fontSize: 13, fontWeight: "700", padding: 16, textAlign: "center" },
  tabRow: {
    backgroundColor: palette.bg,
    borderColor: palette.border,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    padding: 4
  },
  tabButton: {
    alignItems: "center",
    borderRadius: 9,
    flex: 1,
    justifyContent: "center",
    minHeight: 38
  },
  tabButtonActive: { backgroundColor: palette.surface },
  tabText: { color: palette.muted, fontSize: 13, fontWeight: "900" },
  tabTextActive: { color: palette.brand },
  adminList: { gap: 9 },
  adminRow: {
    backgroundColor: palette.bg,
    borderColor: palette.border,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
    padding: 11
  },
  adminRowSelected: { borderColor: palette.brand, borderWidth: 2 },
  adminRowHeader: { alignItems: "center", flexDirection: "row", gap: 10 },
  adminAvatar: { alignItems: "center", backgroundColor: "#EEF4FF", borderRadius: 10, height: 38, justifyContent: "center", width: 38 },
  adminRowText: { flex: 1, minWidth: 0 },
  adminNameRow: { alignItems: "center", flexDirection: "row", gap: 8 },
  adminRowTitle: { color: palette.text, flex: 1, fontSize: 14, fontWeight: "900" },
  adminRowMeta: { color: palette.muted, fontSize: 12, fontWeight: "700", marginTop: 2 },
  adminStatusPill: {
    backgroundColor: palette.openBg,
    borderRadius: 999,
    color: palette.open,
    fontSize: 10,
    fontWeight: "900",
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingVertical: 4
  },
  adminStatusPillInactive: { backgroundColor: "#FDECEC", color: palette.closed },
  adminRowActions: { flexDirection: "row", gap: 6 },
  adminActionButton: {
    alignItems: "center",
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderRadius: 9,
    borderWidth: 1,
    height: 34,
    justifyContent: "center",
    width: 34
  },
  formHeaderRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  formTitle: { color: palette.text, fontSize: 16, fontWeight: "900" },
  inlineEditForm: { borderTopColor: palette.border, borderTopWidth: 1, marginTop: 2, paddingTop: 4 },
  linkText: { color: palette.brand, fontSize: 13, fontWeight: "900" },
  textField: {
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderRadius: 12,
    borderWidth: 1,
    color: palette.text,
    fontSize: 14,
    minHeight: 48,
    paddingHorizontal: 13
  },
  adminRoleField: { marginTop: 12 },
  roleRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  roleChip: { backgroundColor: palette.surface, borderColor: palette.border, borderRadius: 999, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 9 },
  roleActive: { backgroundColor: "#EEF4FF", borderColor: palette.brand },
  roleText: { color: palette.muted, fontWeight: "900" },
  roleTextActive: { color: palette.brand },
  notice: {
    alignItems: "flex-start",
    backgroundColor: "#EEF4FF",
    borderColor: "#DCE8FF",
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
    padding: 11
  },
  noticeText: { color: palette.brand2, flex: 1, fontSize: 13, lineHeight: 18 },
  adminPageActions: { alignItems: "flex-start", marginTop: 26 },
  adminPagePrimaryButton: { marginTop: 0, minWidth: 156 },
  primaryButton: {
    alignItems: "center",
    backgroundColor: palette.brand,
    borderRadius: 10,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    marginTop: 14,
    minHeight: 48,
    paddingHorizontal: 18
  },
  primaryText: { color: "#FFFFFF", fontSize: 14, fontWeight: "900" },
  disabledButton: { opacity: 0.45 },
  secondaryButton: {
    alignItems: "center",
    borderColor: palette.border,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: "center",
    marginTop: 10,
    minHeight: 46,
    paddingHorizontal: 18
  },
  secondaryText: { color: palette.brand, fontSize: 14, fontWeight: "900" },
  sectionRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginBottom: 10, marginTop: 20 },
  sectionTitle: { color: palette.text, fontSize: 18, fontWeight: "900", letterSpacing: 0 },
  nearbyList: { gap: 9 },
  applicationRow: {
    alignItems: "center",
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    padding: 12
  },
  selectedRow: { borderColor: palette.brand, borderWidth: 2 },
  historyIcon: { alignItems: "center", backgroundColor: "#EEF4FF", borderRadius: 10, height: 40, justifyContent: "center", width: 40 },
  historyText: { flex: 1 },
  cardTitle: { color: palette.text, fontSize: 14, fontWeight: "900" },
  cardSub: { color: palette.muted, fontSize: 12, lineHeight: 17, marginTop: 2 },
  statusBadge: {
    alignItems: "center",
    backgroundColor: palette.openBg,
    borderRadius: 999,
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 6
  },
  statusBadgeClosed: { backgroundColor: "#FDECEC" },
  statusBadgeWarning: { backgroundColor: palette.warningBg },
  statusDot: { backgroundColor: palette.open, borderRadius: 3, height: 6, width: 6 },
  statusDotClosed: { backgroundColor: palette.closed },
  statusDotWarning: { backgroundColor: palette.accent },
  statusText: { color: palette.open, fontSize: 11, fontWeight: "900" },
  statusTextClosed: { color: palette.closed },
  statusTextWarning: { color: "#8A5A00" },
  detailCard: {
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14
  },
  detailHeader: { alignItems: "center", flexDirection: "row", gap: 10, marginBottom: 4 },
  detailTitle: { color: palette.text, flexShrink: 1, fontSize: 20, fontWeight: "900" },
  infoRow: { borderBottomColor: palette.border, borderBottomWidth: 1, paddingVertical: 10 },
  infoLabel: { color: palette.muted, fontSize: 11, fontWeight: "900", marginBottom: 3, textTransform: "uppercase" },
  infoValue: { color: palette.text, fontSize: 14, fontWeight: "800" },
  phoneValueRow: { alignItems: "center", flexDirection: "row", gap: 10 },
  phoneValue: { flex: 1 },
  phoneActionRow: { flexDirection: "row", gap: 8 },
  infoIconButton: {
    alignItems: "center",
    backgroundColor: "#EEF4FF",
    borderRadius: 10,
    height: 34,
    justifyContent: "center",
    width: 38
  },
  phoneActionButton: {
    alignItems: "center",
    backgroundColor: "#EEF4FF",
    borderRadius: 10,
    height: 34,
    justifyContent: "center",
    width: 38
  },
  addressValueRow: { alignItems: "center", flexDirection: "row", gap: 8 },
  addressValue: { flex: 1 },
  businessProofImage: {
    backgroundColor: palette.bg,
    borderColor: palette.border,
    borderRadius: 12,
    borderWidth: 1,
    height: 190,
    marginTop: 6,
    width: "100%"
  },
  actionGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 14 },
  actionTile: {
    backgroundColor: palette.surface,
    borderColor: palette.border,
    borderRadius: 14,
    borderWidth: 1,
    flexBasis: "47%",
    flexGrow: 1,
    minHeight: 86,
    padding: 13
  },
  actionIcon: { alignItems: "center", backgroundColor: "#EEF4FF", borderRadius: 9, height: 34, justifyContent: "center", width: 34 },
  actionTitle: { color: palette.text, fontSize: 15, fontWeight: "900", marginTop: 10 },
  historyRow: {
    alignItems: "center",
    backgroundColor: palette.bg,
    borderColor: palette.border,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    padding: 12
  },
  historyNote: { color: palette.muted, fontSize: 12, lineHeight: 17, marginTop: 4 },
  emptyText: { color: palette.muted, fontSize: 13, lineHeight: 18, padding: 12, textAlign: "center" },
  modalKeyboardAvoider: { flex: 1 },
  modalBackdrop: { backgroundColor: "rgba(13,27,42,0.45)", flex: 1, justifyContent: "flex-end", padding: 16 },
  modal: { backgroundColor: palette.surface, borderRadius: 16, gap: 12, maxHeight: "82%", padding: 16 },
  modalTitle: { color: palette.text, fontSize: 22, fontWeight: "900", textTransform: "capitalize" },
  modalCopy: { color: palette.muted, fontSize: 13, lineHeight: 18 },
  noteInput: { minHeight: 96, paddingTop: 12, textAlignVertical: "top" },
  modalActions: { flexDirection: "row", gap: 10 }
});

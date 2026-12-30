import { useCallback, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, Text, TextInput, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { confirmAction } from "@/utils/confirm";
import { helpFaq, securityScope, ticketStatus, validateSupportDraft } from "./help-account.logic";
import { accountActionError, loadSupportTickets, revokeCurrentSession, submitSupportTicket, type SupportTicket } from "./help-account.service";
import { styles } from "./help-account.styles";

export function HelpAndAccountControlsScreen() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [supportOpen, setSupportOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [ticketResult, setTicketResult] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    setLoading(true); setLoadError(null);
    loadSupportTickets(controller.signal).then(setTickets).catch((cause: unknown) => {
      if (!controller.signal.aborted) setLoadError(accountActionError(cause));
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]));

  const sendSupportRequest = async () => {
    const validation = validateSupportDraft({ subject, message });
    if (validation) { setFormError(validation); return; }
    setSubmitting(true); setFormError(null); setTicketResult(null);
    try {
      await submitSupportTicket(subject.trim(), message.trim());
      setTicketResult("Support request sent. We will reply here.");
      setSubject(""); setMessage(""); setSupportOpen(false); setRetry((count) => count + 1);
    } catch (cause) { setFormError(accountActionError(cause)); }
    finally { setSubmitting(false); }
  };

  const signOut = async () => {
    setSigningOut(true); setActionError(null);
    try { await revokeCurrentSession(); router.replace("/welcome"); }
    catch (cause) { setActionError(accountActionError(cause)); setSigningOut(false); }
  };

  return <SafeAreaView style={styles.safeArea}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={styles.back}><Text style={styles.backText}>‹ Back</Text></Pressable>
    <Text accessibilityRole="header" style={styles.title}>Help and account controls</Text>
    <Text style={styles.intro}>Get basic app help, contact support, review available account controls, or sign out securely.</Text>

    <Text accessibilityRole="header" style={styles.section}>Frequently asked questions</Text>
    <View style={styles.card}>{helpFaq.map((faq, index) => <View key={faq.question}>
      {index > 0 ? <View style={styles.divider} /> : null}
      <Text style={styles.faqQuestion}>{faq.question}</Text><Text style={styles.faqAnswer}>{faq.answer}</Text>
    </View>)}</View>

    <Text accessibilityRole="header" style={styles.section}>Contact support</Text>
    <Text style={styles.note}>Do not include passwords, one-time codes, medical records, or unnecessary health details in a support request.</Text>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: supportOpen }} onPress={() => setSupportOpen((open) => !open)} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>{supportOpen ? "Close support form" : "Write to support"}</Text></Pressable>
    {supportOpen ? <View style={styles.card}>
      <TextInput accessibilityLabel="Support request subject" maxLength={160} onChangeText={setSubject} placeholder="Subject" placeholderTextColor="#52616B" style={styles.input} value={subject} />
      <TextInput accessibilityLabel="Support request message" maxLength={5000} multiline onChangeText={setMessage} placeholder="How can we help?" placeholderTextColor="#52616B" style={[styles.input, styles.messageInput]} value={message} />
      {formError ? <Text accessibilityRole="alert" style={styles.error}>{formError}</Text> : null}
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: submitting }} disabled={submitting} onPress={() => void sendSupportRequest()} style={styles.action}><Text style={styles.actionText}>{submitting ? "Sending…" : "Submit support request"}</Text></Pressable>
    </View> : null}
    {ticketResult ? <Text accessibilityLiveRegion="polite" style={styles.success}>{ticketResult}</Text> : null}
    <Text style={styles.note}>We reply here, and tell you by email and phone notification.</Text>

    <Text accessibilityRole="header" style={styles.section}>Your support requests</Text>
    {loading ? <Text accessibilityLiveRegion="polite" style={styles.note}>Loading support requests…</Text> : null}
    {loadError ? <><Text accessibilityRole="alert" style={styles.error}>{loadError}</Text><Pressable accessibilityRole="button" onPress={() => setRetry((count) => count + 1)} style={styles.action}><Text style={styles.actionText}>Retry</Text></Pressable></> : null}
    {!loading && !loadError && tickets.length === 0 ? <Text style={styles.note}>No support requests were returned for your account.</Text> : null}
    {tickets.map((ticket) => <Pressable key={ticket.id} accessibilityRole="button" onPress={() => router.push({ pathname: "/support-request/[ticketId]", params: { ticketId: ticket.id } })} style={styles.card}><Text style={styles.ticketSubject}>{ticket.subject}</Text><Text style={styles.ticketMeta}>{ticketStatus(ticket.status)} · Updated {new Date(ticket.updatedAt).toLocaleString()}</Text><Text style={styles.secondaryText}>Read and reply</Text></Pressable>)}

    <Text accessibilityRole="header" style={styles.section}>Account security</Text>
    <Text style={styles.notice}>{securityScope}</Text>
    <Pressable accessibilityRole="button" onPress={() => router.push("/two-step")} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>Two-step sign-in</Text></Pressable>
    {actionError ? <Text accessibilityRole="alert" style={styles.error}>{actionError}</Text> : null}
    <Pressable accessibilityRole="button" disabled={signingOut} accessibilityState={{ disabled: signingOut }} onPress={() => confirmAction("Sign out?", "You will need your password to sign in again.", "Sign out", () => void signOut())} style={[styles.action, styles.danger]}><Text style={styles.actionText}>{signingOut ? "Signing out…" : "Sign out"}</Text></Pressable>

    <Text accessibilityRole="header" style={styles.section}>Sharing</Text>
    <Pressable accessibilityRole="button" onPress={() => router.push("/sharing-management")} style={[styles.action, styles.secondary]}><Text style={styles.secondaryText}>What you are sharing</Text></Pressable>

    <Text accessibilityRole="header" style={styles.section}>Account deletion</Text>
    <Pressable accessibilityRole="button" onPress={() => router.push("/delete-account")} style={[styles.action, styles.danger]}><Text style={styles.actionText}>Delete my account</Text></Pressable>
  </ScrollView></SafeAreaView>;
}


import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  StatusBar,
} from "react-native";

import { registerUser, loginUser } from "../firebase/auth";

export default function AuthModal({ visible, onClose }) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Missing Information", "Enter your email and password.");
      return;
    }

    if (isRegistering && !username.trim()) {
      Alert.alert("Missing Username", "Enter a username.");
      return;
    }

    if (password.length < 6) {
      Alert.alert("Invalid Password", "Password must be at least 6 characters.");
      return;
    }

    try {
      setLoading(true);

      if (isRegistering) {
        await registerUser(email.trim(), password, username.trim());
        } else {
         await loginUser(email.trim(), password);
        }

      setUsername("");
      setEmail("");
      setPassword("");
      onClose();
    } catch (error) {
      Alert.alert("Authentication Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <StatusBar barStyle="light-content" backgroundColor="#000000" />

      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.header}>
          <Text style={styles.logo}>POCKET DRUM</Text>

          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <Text style={styles.title}>
            {isRegistering ? "Create Account" : "Welcome Back"}
          </Text>

          <Text style={styles.subtitle}>
            {isRegistering
              ? "Create an account to save your beats."
              : "Log in to access your saved beats."}
          </Text>

          {isRegistering && (
            <TextInput
              style={styles.input}
              placeholder="Username"
              placeholderTextColor="#777777"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
            />
          )}

          <TextInput
            style={styles.input}
            placeholder="Email Address"
            placeholderTextColor="#777777"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor="#777777"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
          />

          <TouchableOpacity
            style={styles.submitButton}
            onPress={handleAuth}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#000000" />
            ) : (
              <Text style={styles.submitText}>
                {isRegistering ? "CREATE ACCOUNT" : "LOG IN"}
              </Text>
            )}
          </TouchableOpacity>

          <View style={styles.switchContainer}>
            <Text style={styles.switchText}>
              {isRegistering
                ? "Already have an account?"
                : "Don't have an account?"}
            </Text>

            <TouchableOpacity
              onPress={() => setIsRegistering(!isRegistering)}
            >
              <Text style={styles.switchLink}>
                {isRegistering ? "Log In" : "Sign Up"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.footer}>
          YOUR BEATS. YOUR SOUND.
        </Text>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
    paddingHorizontal: 28,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: Platform.OS === "ios" ? 65 : 35,
  },
  logo: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: 3,
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#1A1A1A",
    justifyContent: "center",
    alignItems: "center",
  },
  closeText: {
    color: "#FFFFFF",
    fontSize: 18,
  },
  content: {
    flex: 1,
    justifyContent: "center",
  },
  title: {
    color: "#FFFFFF",
    fontSize: 34,
    fontWeight: "900",
    marginBottom: 10,
  },
  subtitle: {
    color: "#999999",
    fontSize: 15,
    marginBottom: 35,
  },
  input: {
    backgroundColor: "#171717",
    borderWidth: 1,
    borderColor: "#333333",
    borderRadius: 10,
    padding: 17,
    color: "#FFFFFF",
    fontSize: 15,
    marginBottom: 15,
  },
  submitButton: {
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 10,
  },
  submitText: {
    color: "#000000",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  switchContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 25,
    gap: 6,
  },
  switchText: {
    color: "#999999",
    fontSize: 14,
  },
  switchLink: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 14,
  },
  footer: {
    color: "#555555",
    textAlign: "center",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 3,
    paddingBottom: 30,
  },
});

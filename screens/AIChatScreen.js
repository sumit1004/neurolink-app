import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { database } from '../config/firebase';
import { ref, get, orderByChild, limitToLast, query, onValue, off } from 'firebase/database';
import { getPatientId } from '../utils/patient';
import { getData, pushData, objectToArray } from '../utils/firebase-helpers';

export default function AIChatScreen({ navigation }) {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const scrollViewRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadChatHistory();
  }, []);

  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const loadChatHistory = async () => {
    try {
      setIsLoading(true);
      const patientId = await getPatientId();
      if (!patientId) {
        setMessages([{
          id: 1,
          text: 'Hello! I\'m your AI assistant. How can I help you today?',
          isBot: true,
          timestamp: new Date().toLocaleTimeString(),
        }]);
        setIsLoading(false);
        return;
      }

      const messagesData = await getData(`chat_messages/${patientId}`);
      
      if (messagesData) {
        const messages = objectToArray(messagesData)
          .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
          .slice(-50); // Last 50 messages
        
        const formattedMessages = messages.map((msg) => ({
          id: msg.id,
          text: msg.message,
          isBot: msg.is_bot,
          timestamp: new Date(msg.created_at).toLocaleTimeString(),
        }));
        setMessages(formattedMessages.length > 0 ? formattedMessages : [{
          id: 1,
          text: 'Hello! I\'m your AI assistant. How can I help you today?',
          isBot: true,
          timestamp: new Date().toLocaleTimeString(),
        }]);
      } else {
        setMessages([{
          id: 1,
          text: 'Hello! I\'m your AI assistant. How can I help you today?',
          isBot: true,
          timestamp: new Date().toLocaleTimeString(),
        }]);
      }
    } catch (error) {
      console.error('Error in loadChatHistory:', error);
      setMessages([{
        id: 1,
        text: 'Hello! I\'m your AI assistant. How can I help you today?',
        isBot: true,
        timestamp: new Date().toLocaleTimeString(),
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (inputText.trim() === '') return;

    const patientId = await getPatientId();
    const userText = inputText.trim();
    
    const userMessage = {
      id: Date.now(),
      text: userText,
      isBot: false,
      timestamp: new Date().toLocaleTimeString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');

    // Save user message to Firebase
    if (patientId) {
      await pushData(`chat_messages/${patientId}`, {
        patient_id: patientId,
        message: userText,
        is_bot: false,
        created_at: new Date().toISOString(),
      });
    }

    // Simulate bot response
    setTimeout(async () => {
      const botText = getBotResponse(userText);
      const botResponse = {
        id: Date.now() + 1,
        text: botText,
        isBot: true,
        timestamp: new Date().toLocaleTimeString(),
      };
      setMessages((prev) => [...prev, botResponse]);

      // Save bot response to Firebase
      if (patientId) {
        await pushData(`chat_messages/${patientId}`, {
          patient_id: patientId,
          message: botText,
          is_bot: true,
          created_at: new Date().toISOString(),
        });
      }
    }, 1000);
  };

  const getBotResponse = (userInput) => {
    const lowerInput = userInput.toLowerCase();
    
    if (lowerInput.includes('who') && lowerInput.includes('arjun')) {
      return 'Arjun is your son. You last talked to him yesterday about your health checkup.';
    }
    if (lowerInput.includes('where am i')) {
      return 'You are at your home location. Would you like me to help you navigate somewhere?';
    }
    if (lowerInput.includes('what') && lowerInput.includes('do')) {
      return 'Based on your routine, you should take your morning medicine at 8:00 AM. It\'s currently scheduled for today.';
    }
    if (lowerInput.includes('recap') || lowerInput.includes('summary')) {
      return 'Today\'s recap: You took 2 of 3 medicines, completed your morning walk, and had a video call with your family.';
    }
    
    return 'I understand. Let me help you with that. Would you like to know about your routine, family members, or location?';
  };

  const handleQuickQuestion = (question) => {
    setInputText(question);
    handleSendMessage();
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Text style={styles.backButtonText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AI Chat Assistant</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoText}>
          Ask me anything! Try: "What am I supposed to do now?", "Who is Arjun?", "Where am I?"
        </Text>
      </View>

      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((message) => (
          <View
            key={message.id}
            style={[
              styles.messageBubble,
              message.isBot ? styles.botMessage : styles.userMessage,
            ]}
          >
            <Text
              style={[
                styles.messageText,
                message.isBot ? styles.botMessageText : styles.userMessageText,
              ]}
            >
              {message.text}
            </Text>
            <Text style={styles.timestamp}>{message.timestamp}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.quickQuestions}>
        <Text style={styles.quickQuestionsTitle}>Quick Questions:</Text>
        <View style={styles.quickQuestionsContainer}>
          <TouchableOpacity
            style={styles.quickQuestionButton}
            onPress={() => handleQuickQuestion('What am I supposed to do now?')}
          >
            <Text style={styles.quickQuestionText}>What to do now?</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickQuestionButton}
            onPress={() => handleQuickQuestion('Who is Arjun?')}
          >
            <Text style={styles.quickQuestionText}>Who is Arjun?</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickQuestionButton}
            onPress={() => handleQuickQuestion('Where am I?')}
          >
            <Text style={styles.quickQuestionText}>Where am I?</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickQuestionButton}
            onPress={() => handleQuickQuestion('Day recap')}
          >
            <Text style={styles.quickQuestionText}>Day Recap</Text>
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inputContainer}
      >
        <TextInput
          style={styles.input}
          placeholder="Type your message..."
          placeholderTextColor="#999"
          value={inputText}
          onChangeText={setInputText}
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[styles.sendButton, inputText.trim() === '' && styles.sendButtonDisabled]}
          onPress={handleSendMessage}
          disabled={inputText.trim() === ''}
        >
          <Text style={styles.sendButtonText}>Send</Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 15,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  backButton: {
    padding: 5,
  },
  backButtonText: {
    fontSize: 16,
    color: '#9C27B0',
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#7B1FA2',
  },
  headerPlaceholder: {
    width: 60,
  },
  infoCard: {
    backgroundColor: '#F3E5F5',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  infoText: {
    fontSize: 14,
    color: '#7B1FA2',
    textAlign: 'center',
  },
  messagesContainer: {
    flex: 1,
    padding: 15,
  },
  messagesContent: {
    paddingBottom: 10,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 15,
    borderRadius: 18,
    marginBottom: 10,
  },
  botMessage: {
    backgroundColor: '#FFFFFF',
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  userMessage: {
    backgroundColor: '#9C27B0',
    alignSelf: 'flex-end',
  },
  messageText: {
    fontSize: 18,
    lineHeight: 24,
    marginBottom: 5,
  },
  botMessageText: {
    color: '#333333',
  },
  userMessageText: {
    color: '#FFFFFF',
  },
  timestamp: {
    fontSize: 11,
    color: '#999999',
    marginTop: 5,
  },
  quickQuestions: {
    padding: 15,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  quickQuestionsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666666',
    marginBottom: 10,
  },
  quickQuestionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  quickQuestionButton: {
    backgroundColor: '#F3E5F5',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E1BEE7',
    marginRight: 8,
    marginBottom: 8,
  },
  quickQuestionText: {
    fontSize: 13,
    color: '#7B1FA2',
    fontWeight: '500',
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 15,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
    alignItems: 'flex-end',
  },
  input: {
    flex: 1,
    fontSize: 18,
    color: '#333333',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    maxHeight: 100,
    marginRight: 10,
  },
  sendButton: {
    backgroundColor: '#9C27B0',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 20,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});


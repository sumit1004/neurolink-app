import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

export default function DashboardScreen({ navigation }) {
  const menuButtons = [
    {
      id: 1,
      title: 'Know People',
      icon: '👤',
      screen: 'KnowPeople',
      color: '#2196F3',
    },
    {
      id: 2,
      title: 'My Notes',
      icon: '📝',
      screen: 'Notes',
      color: '#4CAF50',
    },
    {
      id: 3,
      title: 'My Routine',
      icon: '📆',
      screen: 'Routine',
      color: '#FF9800',
    },
    {
      id: 4,
      title: 'AI Chat Assistant',
      icon: '🤖',
      screen: 'AIChat',
      color: '#9C27B0',
    },
    {
      id: 5,
      title: 'Location & Take Me Home',
      icon: '📍',
      screen: 'Location',
      color: '#F44336',
    },
    {
      id: 6,
      title: 'Smartwatch Health',
      icon: '⌚',
      screen: 'Smartwatch',
      color: '#00BCD4',
    },
    {
      id: 7,
      title: 'Settings',
      icon: '⚙️',
      screen: 'Settings',
      color: '#607D8B',
    },
  ];

  const handleButtonPress = (screen) => {
    navigation.navigate(screen);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Dashboard</Text>
      </View>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
      >
        <View style={styles.welcomeCard}>
          <Text style={styles.welcomeText}>Welcome!</Text>
          <Text style={styles.welcomeSubtext}>
            Select an option from the menu below
          </Text>
        </View>

        <View style={styles.buttonsContainer}>
          {menuButtons.map((button) => (
            <TouchableOpacity
              key={button.id}
              style={[styles.menuButton, { borderLeftColor: button.color }]}
              onPress={() => handleButtonPress(button.screen)}
              activeOpacity={0.7}
            >
              <View style={styles.buttonContent}>
                <Text style={styles.buttonIcon}>{button.icon}</Text>
                <Text style={styles.buttonTitle}>{button.title}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1976D2',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  welcomeCard: {
    backgroundColor: '#E3F2FD',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1976D2',
    marginBottom: 8,
  },
  welcomeSubtext: {
    fontSize: 16,
    color: '#666666',
    lineHeight: 22,
  },
  buttonsContainer: {
    paddingBottom: 20,
  },
  menuButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    borderLeftWidth: 5,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonIcon: {
    fontSize: 32,
    marginRight: 15,
  },
  buttonTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    flex: 1,
  },
});


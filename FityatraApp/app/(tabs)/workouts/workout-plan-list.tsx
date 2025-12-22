import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';

export default function WorkoutsScreen() {
  const workouts = [
    'FULL BODY',
    'PUSH - PULL - LEGS',
    'BRO SPLIT',
    'UPPER / LOWER',
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ alignItems: 'center', paddingBottom: 30 }}>
      <Text style={styles.title}>Workout Types</Text>

      {workouts.map((workout, index) => (
        <TouchableOpacity key={index} style={styles.card} activeOpacity={0.8}>
          <Text style={styles.cardText}>{workout}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    paddingTop: 20,
  },
  title: {
    color: '#fff',
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 20,
    alignSelf: 'center',
  },
  card: {
    width: '90%',
    backgroundColor: '#111',
    paddingVertical: 20,
    borderRadius: 20,
    marginBottom: 20,
    alignItems: 'center',
    shadowColor: '#00FF7F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 6,
  },
  cardText: {
    color: '#00FF7F',
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    textShadowColor: '#000',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
});

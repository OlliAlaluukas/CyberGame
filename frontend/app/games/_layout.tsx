import { Stack } from "expo-router";

export default function GamesLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="memory/[areaId]"
        options={{
          headerShown: false
        }}
      />
    </Stack>
  );
}

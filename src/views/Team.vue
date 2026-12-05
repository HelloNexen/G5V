<template>
  <v-container class="team" fluid>
    <v-row class="pb-5">
      <v-col cols="12" class="flex-grow-1">
        <v-card>
          <TeamTable
            v-if="user"
            :user="user"
            :newTeam="newTeam"
            :beforeCreate="validateTeamSpeak"
            :afterCreate="saveTeamSpeak"
          />
        </v-card>
      </v-col>
    </v-row>
    <v-row v-if="!newTeam || user.id > 0" class="pb-5">
      <v-col cols="12">
        <TeamSpeakSettings
          ref="teamspeak"
          :teamId="$route.params.id"
          :creating="newTeam"
        />
      </v-col>
    </v-row>
    <v-row class="justify-center">
      <v-col lg="6" sm="12">
        <v-card>
          <v-card-title>{{ title }}</v-card-title>
          <MatchTable class="justify-center" />
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script>
// @ is an alias to /src
import TeamTable from "@/components/TeamTable";
import MatchTable from "@/components/MatchesTableNoLimits";
import TeamSpeakSettings from "@/components/TeamSpeakSettings";
export default {
  name: "Teams",
  components: {
    TeamTable,
    MatchTable,
    TeamSpeakSettings
  },
  data() {
    return {
      newTeam: false,
      title: "Recent Matches",
      user: {
        admin: false,
        steam_id: "",
        id: -1,
        super_admin: false,
        name: "",
        small_image: "",
        medium_image: "",
        large_image: ""
      }
    };
  },
  async created() {
    this.user = await this.IsLoggedIn();
    if (this.$route.params.id == "create") this.newTeam = true;
  },
  methods: {
    // Team creation: the TeamSpeak settings of the form, saved once the team exists.
    validateTeamSpeak() {
      return this.$refs.teamspeak
        ? this.$refs.teamspeak.validateForNewTeam()
        : true;
    },
    async saveTeamSpeak(teamId) {
      if (this.$refs.teamspeak)
        await this.$refs.teamspeak.saveForNewTeam(teamId);
    }
  }
};
</script>

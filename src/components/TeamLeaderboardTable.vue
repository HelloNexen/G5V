<template>
  <v-container class="TeamLeaderboard" fluid>
    <v-data-table
      :search="search"
      item-key="index"
      class="elevation-1"
      :loading="isLoading"
      :loading-text="$t('misc.LoadText')"
      :headers="headers"
      :items="teams"
      :sort-by="'wins'"
      :sort-desc="['wins']"
      ref="TeamLeaderboardTable"
    >
      <template v-slot:top>
        <v-toolbar flat>
          {{ $t("Leaderboard.TTitle") }}
          <v-spacer />
          <TableSearch v-model="search" />
        </v-toolbar>
      </template>
    </v-data-table>
  </v-container>
</template>

<script>
import TableSearch from "./TableSearch";
export default {
  components: { TableSearch },
  name: "TeamLeaderboard",
  props: {
    seasonid: Number
  },
  data() {
    return {
      search: "",
      teams: [],
      isLoading: true
    };
  },
  created() {
    this.GetLeaderboard();
  },
  computed: {
    headers() {
      return [
        {
          text: this.$t("Leaderboard.TName"),
          align: "start",
          sortable: true,
          value: "name",
          groupable: false
        },
        {
          text: this.$t("Leaderboard.TWin"),
          sortable: true,
          value: "wins",
          groupable: false
        },
        {
          text: this.$t("Leaderboard.TLosses"),
          value: "losses",
          groupable: false
        },
        {
          text: this.$t("Leaderboard.TDiff"),
          value: "rounddiff",
          groupable: false
        }
      ];
    }
  },
  methods: {
    async GetLeaderboard() {
      try {
        let res;
        if (this.seasonid)
          res = await this.GetSeasonTeamLeaderboard(this.seasonid);
        else res = await this.GetTeamLeaderboard();
        if (typeof res == "string") return;
        this.teams = res;
      } catch (error) {
        console.log("Our error: " + error);
      } finally {
        this.isLoading = false;
      }
      return;
    }
  }
};
</script>

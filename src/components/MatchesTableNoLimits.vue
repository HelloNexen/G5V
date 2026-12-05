<template>
  <v-data-table
    :search="search"
    item-key="name"
    class="elevation-1"
    :loading="isLoading"
    :loading-text="$t('misc.LoadText')"
    :headers="headers"
    :items="matches"
    :sort-by="['id']"
    sort-desc
    ref="MatchesTable"
  >
    <template v-slot:item.id="{ item }">
      <router-link
        :to="{ path: '/match/' + item.id }"
        v-if="item.match_status != 'Cancelled'"
      >
        {{ item.id }}
      </router-link>
      <div v-else>
        {{ item.id }}
      </div>
    </template>
    <template v-slot:item.owner="{ item }">
      <router-link :to="{ path: '/user/' + item.user_id }">
        {{ item.owner }}
      </router-link>
    </template>
    <template v-slot:item.team1_string="{ item }">
      <router-link
        :to="{ path: '/teams/' + item.team1_id }"
        v-if="item.team1_id !== null"
      >
        {{ item.team1_string }}
      </router-link>
      <div v-else>
        {{ item.team1_string }}
      </div>
    </template>
    <template v-slot:item.team2_string="{ item }">
      <router-link
        :to="{ path: '/teams/' + item.team2_id }"
        v-if="item.team2_id !== null"
      >
        {{ item.team2_string }}
      </router-link>
      <div v-else>
        {{ item.team2_string }}
      </div>
    </template>
    <template v-slot:item.match_status="{ item }">
      {{ item.match_status }}
      <div v-if="livePauseOf(item)">
        <PauseBadge
          :pause="livePauseOf(item)"
          :team1="item.team1_string"
          :team2="item.team2_string"
        />
      </div>
    </template>
    <template v-slot:top>
      <v-toolbar flat>
        <v-btn
          v-if="isMyMatches && isThereCancelledMatches"
          primary
          @click="deleteCancelled"
          :loading="deletePending"
        >
          {{ $t("Matches.DeleteButton") }}
        </v-btn>
        <v-spacer />
        <TableSearch v-model="search" />
      </v-toolbar>
    </template>
  </v-data-table>
</template>

<script>
import TableSearch from "./TableSearch";
import PauseBadge from "./PauseBadge";
import livePauses from "@/utils/livePauses";
export default {
  components: { PauseBadge, TableSearch },
  mixins: [livePauses],
  props: {
    user: Object
  },
  data() {
    return {
      search: "",
      matches: [],
      isLoading: true,
      deletePending: false,
      isThereCancelledMatches: false
    };
  },
  created() {
    this.GetMatches();
  },
  computed: {
    myMatches() {
      return (
        this.$route.path != "/mymatches" &&
        this.$route.path != "/" &&
        !this.$route.path.toString().includes("season")
      );
    },
    isMyMatches() {
      return this.$route.path == "/mymatches";
    },
    headers() {
      return [
        {
          text: this.$t("Matches.MatchID"),
          align: "start",
          sortable: true,
          value: "id"
        },
        {
          text: this.$t("Matches.Team1"),
          value: "team1_string"
        },
        {
          text: this.$t("Matches.Team2"),
          value: "team2_string"
        },
        {
          text: this.$t("Matches.Status"),
          value: "match_status"
        },
        {
          text: this.$t("Matches.Owner"),
          value: "owner"
        }
      ];
    }
  },
  methods: {
    async GetMatches() {
      try {
        let res;
        if (this.$route.path == "/mymatches") res = await this.GetMyMatches();
        else if (this.$route.path.includes("team"))
          res = await this.GetTeamRecentMatches(this.$route.params.id);
        else if (this.$route.path.includes("user")) {
          if (this.$route.params.id == undefined) {
            res = await this.GetUserRecentMatches(this.user.id);
          } else res = await this.GetUserRecentMatches(this.$route.params.id);
          if (res.length == 0)
            res = await this.GetPlayerStatRecentMatches(this.$route.params.id);
        } else if (this.$route.path.includes("season"))
          res = await this.GetSeasonRecentMatches(this.$route.params.id);
        else res = await this.GetAllMatches();
        if (typeof res == "string") res = [];
        else {
          res.forEach(async match => {
            const ownerRes = await this.GetUserData(match.user_id);
            let teamId =
              match.team1_id == null ? match.team2_id : match.team1_id;
            const statusRes = await this.GetMatchResult(teamId, match.id);
            match.owner = ownerRes.name;
            match.match_status = statusRes;
            if (match.cancelled == 1) this.isThereCancelledMatches = true;
            this.matches.push(match);
          });
        }
      } catch (error) {
        console.log(error);
      } finally {
        this.isLoading = false;
      }
      return;
    },
    async deleteCancelled() {
      this.deletePending = true;
      await this.DeleteMyCancelledMatches();
      this.deletePending = false;
      this.matches = [];
      this.isLoading = true;
      this.isThereCancelledMatches = false;
      await this.GetMatches();
    }
  }
};
</script>

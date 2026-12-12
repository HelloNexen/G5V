<template>
  <v-data-table
    item-key="name"
    class="elevation-1"
    :loading="isLoading"
    :loading-text="$t('misc.LoadText')"
    :headers="headers"
    :items="matches"
    :options.sync="options"
    :server-items-length="totalMatches"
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
        <!-- Quick filter: only the matches in progress (status "Live"). -->
        <v-chip
          class="mr-4"
          filter
          color="red"
          :outlined="!liveOnly"
          :text-color="liveOnly ? 'white' : 'red'"
          :input-value="liveOnly"
          @click="liveOnly = !liveOnly"
        >
          {{ $t("Matches.LiveOnly") }} ({{ liveCount }})
        </v-chip>
        <TableSearch v-model="search" />
      </v-toolbar>
    </template>
  </v-data-table>
</template>

<script>
import TableSearch from "./TableSearch";
import { filterBySearch } from "@/utils/tableSearch";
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
      liveOnly: false,
      liveCount: 0,
      matches: [],
      isLoading: true,
      isThereCancelledMatches: false,
      totalMatches: -1,
      options: {},
      deletePending: false
    };
  },
  computed: {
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
          value: "match_status",
          sortable: false
        },
        {
          text: this.$t("Matches.Owner"),
          value: "owner"
        }
      ];
    },
    isMyMatches() {
      return this.$route.path == "/mymatches";
    }
  },
  watch: {
    options: {
      async handler() {
        await this.pageUpdate();
      },
      deep: true
    },
    // The list is paged here: searched again from the first page, once typing stops.
    search() {
      clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(() => {
        if (this.options.page !== 1)
          this.options = { ...this.options, page: 1 };
        else this.pageUpdate();
      }, 300);
    },
    // Same as the search: back to the first page.
    liveOnly() {
      if (this.options.page !== 1) this.options = { ...this.options, page: 1 };
      else this.pageUpdate();
    }
  },
  methods: {
    async pushMatchData(resultArray) {
      this.isLoading = true;
      let matches = [];
      let matchString;
      let team1Score,
        team2Score = 0;
      resultArray.forEach(async match => {
        if (match.max_maps == 1) {
          team1Score =
            match.team1_mapscore == undefined ? 0 : match.team1_mapscore;
          team2Score =
            match.team2_mapscore == undefined ? 0 : match.team2_mapscore;
        } else {
          team1Score = match.team1_score == undefined ? 0 : match.team1_score;
          team2Score = match.team2_score == undefined ? 0 : match.team2_score;
        }
        // In progress: started, not finished and not cancelled.
        match.is_live =
          match.end_time == null &&
          (match.cancelled == 0 || match.cancelled == null) &&
          match.start_time != null;
        if (match.is_live) {
          matchString = `Live, ${team1Score}:${team2Score} vs ${match.team2_string}`;
        } else if (team1Score < team2Score) {
          matchString = `Lost, ${team1Score}:${team2Score} vs ${match.team2_string}`;
        } else if (team1Score > team2Score) {
          matchString = `Won, ${team1Score}:${team2Score} vs ${match.team2_string}`;
        } else if (match.cancelled == 1) {
          matchString = "Cancelled";
        } else if (team1Score == team2Score && match.forfeit != 1) {
          matchString = `Tied, ${team1Score}:${team2Score} vs ${match.team2_string}`;
        } else if (match.winner == match.team1_id) {
          matchString = `Forfeit win vs ${match.team2_string}`;
        } else if (match.winner == match.team2_id) {
          matchString = `Forfeit loss vs ${match.team2_string}`;
        }
        match.match_status = matchString;
        if (match.cancelled == 1) this.isThereCancelledMatches = true;
        await matches.push(match);
      });
      this.isLoading = false;
      return matches;
    },
    async pageUpdate() {
      let count =
        this.$route.path == "/mymatches"
          ? await this.GetMyMatches()
          : await this.GetAllMatches();
      const { sortBy, sortDesc, page, itemsPerPage } = this.options;
      if (typeof count == "string") count = [];
      if (sortBy.length === 1 && sortDesc.length === 1) {
        count = count.sort((a, b) => {
          const sortA = a[sortBy[0]];
          const sortB = b[sortBy[0]];
          if (sortDesc[0]) {
            if (sortA < sortB) return 1;
            if (sortA > sortB) return -1;
            return 0;
          } else {
            if (sortA < sortB) return -1;
            if (sortA > sortB) return 1;
            return 0;
          }
        });
      }
      // The status shown can be searched too: it is computed for all the matches, before filtering and paging.
      count = filterBySearch(await this.pushMatchData(count), this.search, [
        "id",
        "team1_string",
        "team2_string",
        "match_status",
        "owner"
      ]);
      // Number shown on the "in progress" chip: the live matches among those the search keeps.
      this.liveCount = count.filter(match => match.is_live).length;
      if (this.liveOnly) count = count.filter(match => match.is_live);
      this.totalMatches = count.length;
      if (itemsPerPage > 0) {
        count = count.slice((page - 1) * itemsPerPage, page * itemsPerPage);
      }
      this.matches = count;
      return;
    },
    async deleteCancelled() {
      this.deletePending = true;
      await this.DeleteMyCancelledMatches();
      this.deletePending = false;
      this.matches = [];
      this.isLoading = true;
      this.isThereCancelledMatches = false;
      await this.pageUpdate();
    }
  }
};
</script>

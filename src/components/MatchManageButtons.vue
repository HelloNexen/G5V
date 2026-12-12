<template>
  <span v-if="canUnlink || canDelete" class="match-manage-buttons">
    <v-btn
      v-if="canUnlink"
      outlined
      small
      color="warning"
      class="ml-2"
      @click="unlinkDialog = true"
    >
      <v-icon left small>mdi-link-variant-off</v-icon>
      {{ $t("MatchManage.Unlink") }}
    </v-btn>
    <v-btn
      v-if="canDelete"
      outlined
      small
      color="error"
      class="ml-2"
      @click="deleteDialog = true"
    >
      <v-icon left small>mdi-delete</v-icon>
      {{ $t("MatchManage.Delete") }}
    </v-btn>

    <v-dialog v-model="unlinkDialog" max-width="560">
      <v-card>
        <v-card-title class="headline">
          {{ $t("MatchManage.UnlinkTitle", { id: matchInfo.id }) }}
        </v-card-title>
        <v-card-text class="text-left">
          {{ $t("MatchManage.UnlinkText") }}
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text @click="unlinkDialog = false">
            {{ $t("misc.Cancel") }}
          </v-btn>
          <v-btn color="warning" text :loading="working" @click="unlink">
            {{ $t("MatchManage.UnlinkConfirm") }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="deleteDialog" max-width="560">
      <v-card>
        <v-card-title class="headline">
          {{ $t("MatchManage.DeleteTitle", { id: matchInfo.id }) }}
        </v-card-title>
        <v-card-text class="text-left">
          {{ $t("MatchManage.DeleteText") }}
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn text @click="deleteDialog = false">
            {{ $t("misc.Cancel") }}
          </v-btn>
          <v-btn color="error" text :loading="working" @click="remove">
            {{ $t("MatchManage.DeleteConfirm") }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar v-model="snackbar" :color="snackbarColor" timeout="6000">
      {{ snackbarText }}
    </v-snackbar>
  </span>
</template>

<script>
export default {
  name: "MatchManageButtons",
  props: {
    matchInfo: Object,
    user: Object
  },
  data() {
    return {
      unlinkDialog: false,
      deleteDialog: false,
      working: false,
      snackbar: false,
      snackbarText: "",
      snackbarColor: "success"
    };
  },
  computed: {
    finished() {
      const m = this.matchInfo || {};
      return Boolean(m.end_time) || m.cancelled == 1 || m.forfeit == 1;
    },
    canUnlink() {
      return (
        this.user?.id != null &&
        this.IsAnyAdmin(this.user) &&
        Boolean(this.matchInfo?.toornament_match_id)
      );
    },
    canDelete() {
      return this.user?.super_admin == 1 && this.finished;
    }
  },
  methods: {
    notify(text, color = "success") {
      this.snackbarText = text;
      this.snackbarColor = color;
      this.snackbar = true;
    },
    async unlink() {
      this.working = true;
      const res = await this.UnlinkMatchFromToornament(this.matchInfo.id);
      this.working = false;
      this.unlinkDialog = false;
      if (!res.ok) return this.notify(res.message, "error");
      this.notify(this.$t("MatchManage.Unlinked"));
      this.$emit("changed");
    },
    async remove() {
      this.working = true;
      const res = await this.DeleteFinishedMatch(this.matchInfo.id);
      this.working = false;
      this.deleteDialog = false;
      if (!res.ok) return this.notify(res.message, "error");
      this.$router.push("/matches");
    }
  }
};
</script>

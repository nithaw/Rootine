import torch
import torch.nn as nn
from features import EYE_IDX, POSE_IDX


class Branch(nn.Module):
    """Satu cabang: Conv1D (pola lokal) -> GRU (pola waktu) -> 1 logit."""

    def __init__(self, c_in, hid=32, p=0.3):
        super().__init__()
        self.conv = nn.Sequential(
            nn.Conv1d(c_in, hid, 5, padding=2), nn.BatchNorm1d(hid), nn.ReLU(),
            nn.Conv1d(hid, hid, 5, padding=2), nn.BatchNorm1d(hid), nn.ReLU(),
        )
        self.gru = nn.GRU(hid, hid, batch_first=True)
        self.drop = nn.Dropout(p)
        self.out = nn.Linear(hid, 1)

    def forward(self, x):                      # x: (batch, waktu, kanal)
        h = self.conv(x.transpose(1, 2)).transpose(1, 2)
        _, hn = self.gru(h)
        return self.out(self.drop(hn[-1])).squeeze(1)


class Net(nn.Module):
    """Dua cabang terpisah: mata -> mengantuk, yaw/pitch -> distraksi."""

    def __init__(self, hid=32):
        super().__init__()
        self.eye = Branch(len(EYE_IDX), hid)
        self.pose = Branch(len(POSE_IDX), hid)

    def forward(self, x):                      # x: (batch, waktu, 7)
        return torch.stack([self.eye(x[:, :, EYE_IDX]), self.pose(x[:, :, POSE_IDX])], dim=1)
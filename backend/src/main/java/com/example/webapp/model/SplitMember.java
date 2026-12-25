package com.example.webapp.model;

import jakarta.persistence.*;

@Entity
@Table(name = "split_members")
public class SplitMember {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "group_id", nullable = false)
    private SplitGroup group;

    @Column(nullable = false)
    private String name;

    @Column(name = "mobile_number")
    private String mobileNumber;

    @Column(name = "upi_id")
    private String upiId;

    @Column(name = "avatar_color")
    private String avatarColor = "#6C3BF5";

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public SplitGroup getGroup() { return group; }
    public void setGroup(SplitGroup group) { this.group = group; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getMobileNumber() { return mobileNumber; }
    public void setMobileNumber(String mobileNumber) { this.mobileNumber = mobileNumber; }

    public String getUpiId() { return upiId; }
    public void setUpiId(String upiId) { this.upiId = upiId; }

    public String getAvatarColor() { return avatarColor != null ? avatarColor : "#6C3BF5"; }
    public void setAvatarColor(String avatarColor) { this.avatarColor = avatarColor; }
}
